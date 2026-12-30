import type { Server } from "http";
import { prisma } from "@varkaya/database";
import app from "./app";
import { isProduction } from "./lib/config";
import { startJobs, stopJobs } from "./lib/jobs";
import { applyNewBrand } from "./lib/new-brand";
import { applyNewLook } from "./lib/new-look";
import { updateDatabase } from "./lib/update-database";

const port = process.env.PORT || 4000;
let server: Server | undefined;

// One forgotten rejection must not take the shop offline.
process.on("unhandledRejection", (reason) => console.error("Unhandled rejection:", reason));

async function start() {
  // The previous version keeps serving the shop until this one answers its health check (see railway.toml).
  // While developing, use "pnpm db:migrate".
  if (isProduction) {
    await updateDatabase();
    await applyNewBrand()
      .then((log) => log && console.log("The content was changed to the new brand:", log.join("; ")))
      .catch((err) => console.error("The content could not be changed to the new brand:", err));
    await applyNewLook()
      .then((log) => log && console.log("The shop has its new look:", log.join("; ")))
      .catch((err) => console.error("The shop could not get its new look:", err));
  }
  server = app.listen(port, () => console.log(`Varkaya API running on http://localhost:${port}`));
  // Longer than the proxy in front keeps a connection. Otherwise it sometimes uses one that was just closed, and the visitor sees an error.
  server.keepAliveTimeout = 75_000;
  server.headersTimeout = 80_000;
  server.requestTimeout = 120_000;
  startJobs();
}

start().catch((err) => {
  console.error("The API could not start:", err);
  process.exit(1);
});

// Let running requests (such as a checkout) finish before a deploy replaces this process.
for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.once(signal, () => {
    setTimeout(() => process.exit(1), 25_000).unref();
    const closed = new Promise<void>((resolve) => (server ? server.close(() => resolve()) : resolve()));
    void Promise.all([closed, stopJobs()]).then(() => prisma.$disconnect()).finally(() => process.exit(0));
  });
}
