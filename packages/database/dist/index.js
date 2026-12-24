"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.prisma = void 0;
const client_1 = require("@prisma/client");
/**
 * Without a limit Prisma opens connections by the number of processors, which on a large host is more than the
 * database accepts. DATABASE_POOL is per running copy: copies × DATABASE_POOL has to stay below the database's own limit.
 */
function databaseUrl() {
    const raw = process.env.DATABASE_URL;
    if (!raw)
        return undefined;
    try {
        const url = new URL(raw);
        const setDefault = (key, value) => { if (!url.searchParams.has(key))
            url.searchParams.set(key, value); };
        setDefault("connection_limit", String(Number(process.env.DATABASE_POOL) || 10));
        setDefault("pool_timeout", "10");
        setDefault("connect_timeout", "10");
        // One forgotten slow query must not hold a connection for ever. PgBouncer does not accept these.
        if (url.searchParams.get("pgbouncer") !== "true")
            setDefault("options", "-c statement_timeout=20000 -c idle_in_transaction_session_timeout=30000");
        // PostgreSQL does not read "+" as a space
        url.search = url.searchParams.toString().replaceAll("+", "%20");
        return url.href;
    }
    catch {
        return raw;
    }
}
const globalForPrisma = globalThis;
// The columns left out here are only for the database itself, or are kept until a later migration removes them.
exports.prisma = globalForPrisma.prisma ?? new client_1.PrismaClient({
    datasourceUrl: databaseUrl(),
    omit: { product: { searchText: true }, customer: { legacyAddresses: true }, cart: { legacyItems: true }, order: { idempotencyKey: true } },
});
if (process.env.NODE_ENV !== "production")
    globalForPrisma.prisma = exports.prisma;
__exportStar(require("@prisma/client"), exports);
