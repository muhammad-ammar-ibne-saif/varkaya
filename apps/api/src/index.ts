// Railway updates the database before it starts this server. See preDeployCommand in railway.toml.
import { prisma } from "@varkaya/database";
import app from "./app";

const port = process.env.PORT || 4000;

const server = app.listen(port, () => {
  console.log(`Varkaya API running on http://localhost:${port}`);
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
