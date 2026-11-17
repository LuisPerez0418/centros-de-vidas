import { Router } from 'express';
import { RolUsuario } from '@prisma/client';
import { periodoController } from './periodo.controller';
import { verificarToken } from '../../middlewares/auth.middleware';
import { requerirRoles } from '../../middlewares/role.middleware';
import { validarUuidParam } from '../../middlewares/uuid.middleware';

// ============================================================================
// RUTAS DE SEGUIMIENTO MENSUAL Y DASHBOARD (/api/v1/seguimiento)
// ============================================================================

const router = Router();

// 1. Todas las rutas exigen JWT válido y aislamiento Multi-tenant
router.use(verificarToken);

// Middleware RBAC exclusivo para Coordinador / Administrador del Centro
const soloCoordinadorOAdmin = requerirRoles([
  RolUsuario.ADMIN_CENTRO,
  RolUsuario.SUPER_ADMIN,
]);

// Abrir período mensual (Restringido a Coordinador/Administrador)
router.post('/periodos', soloCoordinadorOAdmin, (req, res) =>
  periodoController.abrirPeriodo(req, res)
);

// Cerrar período mensual (Restringido a Coordinador/Administrador)
router.patch(
  '/periodos/:id/cerrar',
  validarUuidParam('id'),
  soloCoordinadorOAdmin,
  (req, res) => periodoController.cerrarPeriodo(req, res)
);

// Alias directo PATCH /:id/cerrar dentro del router de seguimiento
router.patch(
  '/:id/cerrar',
  validarUuidParam('id'),
  soloCoordinadorOAdmin,
  (req, res) => periodoController.cerrarPeriodo(req, res)
);

// Asignar plan de atención mensual (Restringido a Coordinador/Administrador)
router.post('/planes', soloCoordinadorOAdmin, (req, res) =>
  periodoController.asignarPlan(req, res)
);

// Consultar períodos mensuales del centro
router.get('/periodos', (req, res) => periodoController.listarPeriodos(req, res));

// Consultar estado de progreso mensual de un adulto mayor
router.get(
  '/progreso/:adultoMayorId/:periodoMensualId',
  validarUuidParam('adultoMayorId'),
  validarUuidParam('periodoMensualId'),
  (req, res) => periodoController.consultarProgresoMes(req, res)
);

// Dashboard: Resumen global del mes (Adultos mayores, valoraciones y áreas con más pendientes)
router.get(
  '/dashboard/resumen-mes/:periodoMensualId',
  validarUuidParam('periodoMensualId'),
  (req, res) => periodoController.obtenerDashboardResumenMes(req, res)
);

// Alias para cuando el router se monta en `/api/v1/dashboard`
router.get(
  '/resumen-mes/:periodoMensualId',
  validarUuidParam('periodoMensualId'),
  (req, res) => periodoController.obtenerDashboardResumenMes(req, res)
);

export default router;
