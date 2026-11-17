import { Router } from 'express';
import { RolUsuario } from '@prisma/client';
import { valoracionController } from './valoracion.controller';
import { verificarToken } from '../../middlewares/auth.middleware';
import { requerirRoles } from '../../middlewares/role.middleware';
import { validarUuidParam } from '../../middlewares/uuid.middleware';

// ============================================================================
// RUTAS DE VALORACIONES CLÍNICAS (/api/v1/valoraciones)
// ============================================================================

const router = Router();

// 1. Todas las rutas exigen JWT válido y aislamiento Multi-tenant (`centro_vida_id`)
router.use(verificarToken);

// 2. Solo Profesionales y Administradores del Centro pueden consultar, guardar y finalizar valoraciones
const rolesClinicos = requerirRoles([
  RolUsuario.PROFESIONAL,
  RolUsuario.ADMIN_CENTRO,
  RolUsuario.SUPER_ADMIN,
]);

// Consultar valoraciones de un adulto mayor en un período mensual
router.get(
  '/adulto/:adultoMayorId/periodo/:periodoMensualId',
  validarUuidParam('adultoMayorId'),
  validarUuidParam('periodoMensualId'),
  rolesClinicos,
  (req, res) => valoracionController.listarPorAdultoYPeriodo(req, res)
);

// Consultar una valoración específica por su ID
router.get('/:id', validarUuidParam('id'), rolesClinicos, (req, res) =>
  valoracionController.findOne(req, res)
);

// Guardar o actualizar borrador
router.post('/borrador', rolesClinicos, (req, res) =>
  valoracionController.guardarBorrador(req, res)
);

// Finalizar valoración (inmutable una vez cerrada)
router.patch(
  '/:id/finalizar',
  validarUuidParam('id'),
  rolesClinicos,
  (req, res) => valoracionController.finalizar(req, res)
);

export default router;
