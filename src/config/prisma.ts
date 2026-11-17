import { PrismaClient } from '@prisma/client';

// ============================================================================
// SINGLETON DE PRISMA CLIENT
// ============================================================================
// Evita agotar el pool de conexiones de PostgreSQL durante el hot-reloading
// (ts-node-dev / nodemon) en entorno de desarrollo.

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log:
      process.env.NODE_ENV === 'development'
        ? ['query', 'warn', 'error']
        : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

export default prisma;
