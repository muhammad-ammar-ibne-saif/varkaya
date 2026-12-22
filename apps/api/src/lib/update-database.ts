import { execFile } from "child_process";
import { dirname, join } from "path";

let state: "not needed" | "running" | "current" | "failed" = "not needed";
/** Shown by the health check. */
export const databaseUpdateState = () => state;

/**
 * Adds the columns and tables that this version needs. "db push" refuses to run when data would be lost,
 * and does nothing when the database is up to date.
 */
export function updateDatabase(): Promise<void> {
  state = "running";
  return new Promise((resolve) => {
    const finish = (error: unknown, output = "") => {
      state = error ? "failed" : "current";
      if (error) console.error("The database could not be updated:", error, output);
      else console.log("The database is up to date");
      resolve();
    };
    try {
      const root = dirname(require.resolve("@varkaya/database/package.json"));
      const prisma = join(dirname(require.resolve("prisma/package.json", { paths: [root] })), "build", "index.js");
      const args = [prisma, "db", "push", "--skip-generate", "--schema", join(root, "prisma", "schema.prisma")];
      execFile(process.execPath, args, { timeout: 120_000 }, (error, stdout, stderr) => finish(error && error.message, stdout + stderr));
    } catch (error) {
      finish(error);
    }
  });
}
