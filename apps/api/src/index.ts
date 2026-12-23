import { prisma } from "@varkaya/database";
import app from "./app";
import { isProduction } from "./lib/config";
import { applyNewBrand } from "./lib/new-brand";
import { updateDatabase } from "./lib/update-database";

const port = process.env.PORT || 4000;

const server = app.listen(port, () => {
  console.log(`Varkaya API running on http://localhost:${port}`);
  // After listening, so that the shop stays reachable meanwhile. Use "pnpm db:push" while developing.
  if (isProduction) void updateDatabase().then(applyNewBrand).then((log) => log && console.log("The content was changed to the new brand:", log.join("; "))).catch((err) => console.error("The content could not be changed to the new brand:", err));
});

// One forgotten rejection must not take the shop offline.
process.on("unhandledRejection", (reason) => console.error("Unhandled rejection:", reason));

// Let running requests (such as a checkout) finish before a deploy replaces this process.
for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.on(signal, () => {
    server.close(() => {
      void prisma.$disconnect().finally(() => process.exit(0));
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  });
}
