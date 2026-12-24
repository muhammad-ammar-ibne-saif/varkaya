import { PrismaClient } from "@prisma/client";

/**
 * Without a limit Prisma opens connections by the number of processors, which on a large host is more than the
 * database accepts. DATABASE_POOL is per running copy: copies × DATABASE_POOL has to stay below the database's own limit.
 */
function databaseUrl(): string | undefined {
  const raw = process.env.DATABASE_URL;
  if (!raw) return undefined;
  try {
    const url = new URL(raw);
    const setDefault = (key: string, value: string) => { if (!url.searchParams.has(key)) url.searchParams.set(key, value); };
    setDefault("connection_limit", String(Number(process.env.DATABASE_POOL) || 10));
    setDefault("pool_timeout", "10");
    setDefault("connect_timeout", "10");
    // One forgotten slow query must not hold a connection for ever. PgBouncer does not accept these.
    if (url.searchParams.get("pgbouncer") !== "true") setDefault("options", "-c statement_timeout=20000 -c idle_in_transaction_session_timeout=30000");
    // PostgreSQL does not read "+" as a space
    url.search = url.searchParams.toString().replaceAll("+", "%20");
    return url.href;
  } catch {
    return raw;
  }
}

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

// The columns left out here are only for the database itself, or are kept until a later migration removes them.
export const prisma = globalForPrisma.prisma ?? new PrismaClient({
  datasourceUrl: databaseUrl(),
  omit: { product: { searchText: true }, customer: { legacyAddresses: true }, cart: { legacyItems: true }, order: { idempotencyKey: true } },
}) as unknown as PrismaClient;

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export * from "@prisma/client";
