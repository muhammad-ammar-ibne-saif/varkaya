// Brings a database to the newest version. The API runs this before it starts, and "pnpm db:migrate" runs it by hand.
const { execFile } = require("child_process");
const { dirname, join } = require("path");
const { prisma } = require("./dist/index.js");

function runPrisma(...args) {
  const cli = join(dirname(require.resolve("prisma/package.json")), "build", "index.js");
  return new Promise((resolve, reject) => {
    execFile(process.execPath, [cli, ...args], { cwd: __dirname, timeout: 240_000 }, (error, stdout, stderr) => {
      if (error) reject(new Error(`prisma ${args.join(" ")}: ${stderr || stdout || error.message}`));
      else resolve(stdout);
    });
  });
}

const tableExists = async (name) => (await prisma.$queryRaw`SELECT to_regclass(${`public.${name}`}) IS NOT NULL AS found`)[0].found;

/** Throws when it fails. The database is then as it was before. */
async function migrate() {
  // Several copies can start together. The others wait here and then find nothing left to do.
  await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SET LOCAL idle_in_transaction_session_timeout = 0`;
    await tx.$executeRaw`SET LOCAL statement_timeout = 0`;
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(726355)`;

    if (await tableExists("_prisma_migrations")) {
      // PostgreSQL undoes a migration that fails as a whole, so it can simply be tried again.
      const failed = await prisma.$queryRaw`SELECT migration_name AS name FROM "_prisma_migrations" WHERE finished_at IS NULL AND rolled_back_at IS NULL`;
      for (const { name } of failed) await runPrisma("migrate", "resolve", "--rolled-back", name);
    } else if (await tableExists("products")) {
      // A shop from before there were migrations: bring it to the starting point and mark that as done.
      await runPrisma("db", "push", "--skip-generate", "--schema", "prisma/baseline.prisma");
      await runPrisma("migrate", "resolve", "--applied", "0_init");
    }
    await runPrisma("migrate", "deploy");
  }, { timeout: 280_000, maxWait: 60_000 });
}

module.exports = { migrate };

if (require.main === module) {
  migrate()
    .then(() => console.log("The database is up to date"))
    .catch((err) => { console.error(err.message); process.exitCode = 1; })
    .finally(() => prisma.$disconnect());
}
