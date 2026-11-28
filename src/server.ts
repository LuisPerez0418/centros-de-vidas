import dotenv from 'dotenv';
// Cargar variables de entorno antes de importar el resto de la aplicación
dotenv.config();

import app from './app';
import prisma from './config/prisma';

const PORT = Number(process.env.PORT) || 4000;

async function bootstrap(): Promise<void> {
  try {
    // Intentar verificar conexión activa con PostgreSQL
    try {
      await prisma.$connect();
      console.log('✅ Conexión establecida con PostgreSQL (Prisma ORM)');
    } catch (dbError) {
      console.warn('⚠️ No se pudo conectar a PostgreSQL en este momento:', (dbError as Error).message);
      console.warn('⚠️ El servidor HTTP iniciará para responder peticiones de salud y desarrollo.');
    }

    const server = app.listen(PORT, () => {
      console.log(`🚀 Servidor ejecutándose en http://localhost:${PORT}`);
      console.log(`🩺 Health check disponible en http://localhost:${PORT}/api/health`);
    });

    // Apagado elegante (Graceful Shutdown) para liberar conexiones de base de datos
    const shutdown = async (signal: string) => {
      console.log(`\n⚠️ Señal ${signal} recibida. Cerrando servidor y desconectando Prisma...`);
      server.close(async () => {
        await prisma.$disconnect();
        console.log('🛑 Conexión con PostgreSQL cerrada correctamente.');
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('❌ Error crítico al iniciar el servidor:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

bootstrap();
