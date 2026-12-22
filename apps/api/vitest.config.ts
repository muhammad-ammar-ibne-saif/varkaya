import { defineConfig } from "vitest/config";

// Integration tests create and delete rows, so they only ever run against a separate database.
const testDatabase = process.env.TEST_DATABASE_URL ?? "";
if (testDatabase && !/test/i.test(new URL(testDatabase).pathname)) {
  throw new Error("TEST_DATABASE_URL must point to a database with 'test' in its name");
}

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    include: ["src/**/*.test.ts"],
    testTimeout: 15000,
    hookTimeout: 30000,
    env: {
      DATABASE_URL: testDatabase || "postgresql://unused:unused@localhost:1/unused",
      JWT_SECRET: "test-secret-0123456789",
      WEBHOOK_SECRET: "test-webhook-secret",
      RATE_LIMIT_DISABLED: "1",
      N8N_WEBHOOK_URL: "",
      SMTP_HOST: "localhost",
      SMTP_PORT: "1",
    },
  },
});
