"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const globalForPrisma = globalThis;
exports.prisma = globalForPrisma.prisma ?? new client_1.PrismaClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = exports.prisma;
var client_2 = require("@prisma/client");
Object.keys(client_2).forEach(function (k) {
  if (k !== "default" && !Object.prototype.hasOwnProperty.call(exports, k))
    Object.defineProperty(exports, k, { enumerable: true, get: function () { return client_2[k]; } });
});
