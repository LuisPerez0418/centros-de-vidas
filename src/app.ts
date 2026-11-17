import express, { Application, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import authRoutes from './modules/auth/auth.routes';
import centroVidaRoutes from './modules/centros-vida/centro-vida.routes';
import adultosRoutes from './modules/adultos-mayores/adultos.routes';
import usuariosRoutes from './modules/usuarios/usuarios.routes';
import areaRoutes from './modules/areas-atencion/area.routes';
import periodoRoutes from './modules/seguimiento/periodo.routes';
import valoracionRoutes from './modules/valoraciones/valoracion.routes';
import auditRoutes from './modules/audit-logs/audit.routes';

// ============================================================================
// CONFIGURACIÓN BASE DE EXPRESS (MONOLITO MODULAR)
// ============================================================================

const app: Application = express();

// 1. Middlewares Globales de Seguridad y Parsing
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Límite defensivo en payloads JSON para prevenir ataques de denegación de servicio (DoS)
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// 2. Endpoint de Health Check (Verificación de estado del servicio)
app.get('/api/health', (_req: Request, res: Response) => {
  res.status(200).json({
    ok: true,
    service: 'Sistema de Gestión Centros de Vida API (Multi-tenant)',
    timestamp: new Date().toISOString(),
  });
});

// 3. Registro de Módulos del Dominio (API v1)
app.use('/api/v1/auth', authRoutes);
app.use('/api/auth', authRoutes); // Alias compatible con versión previa
app.use('/api/v1/centros-vida', centroVidaRoutes);
app.use('/api/v1/adultos-mayores', adultosRoutes);
app.use('/api/v1/usuarios', usuariosRoutes);
app.use('/api/v1/areas-atencion', areaRoutes);
app.use('/api/v1/seguimiento', periodoRoutes);
app.use('/api/v1/dashboard', periodoRoutes); // Permite llamar a GET /api/v1/dashboard/resumen-mes/:periodoMensualId
app.use('/api/v1/valoraciones', valoracionRoutes);
app.use('/api/v1/audit-logs', auditRoutes);

// 4. Manejo de Rutas No Encontradas (404)
app.use((req: Request, res: Response) => {
  res.status(404).json({
    ok: false,
    message: `Ruta no encontrada: [${req.method}] ${req.originalUrl}`,
  });
});

// 5. Middleware Global de Manejo Defensivo de Errores
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[GlobalErrorHandler]:', err.message);

  res.status(500).json({
    ok: false,
    message: 'Error interno del servidor',
    ...(process.env.NODE_ENV === 'development' && { detail: err.message }),
  });
});

export default app;
