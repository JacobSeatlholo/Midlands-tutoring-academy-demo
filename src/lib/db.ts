/**
 * Prisma client singleton.
 *
 * Avoids exhausting the DB connection pool in Next.js dev (hot reload creates a
 * new PrismaClient each time without this guard). Standard Prisma + Next pattern.
 */

import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
