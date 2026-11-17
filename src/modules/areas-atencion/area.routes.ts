import { Router } from 'express';
import { RolUsuario } from '@prisma/client';
import { areaController } from './area.controller';
import { verificarToken } from '../../middlewares/auth.middleware';
import { requerirRoles } from '../../middlewares/role.middleware';
import { validarUuidParam } from '../../middlewares/uuid.middleware';

// ============================================================================
// RUTAS DE ÁREAS DE ATENCIÓN (/api/v1/areas-atencion)
// ============================================================================

const router = Router();

// 1. Todas las rutas exigen JWT válido y aislamiento Multi-tenant (`centro_vida_id`)
router.use(verificarToken);

// 2. Consulta disponible para todos los usuarios autenticados del Centro de Vida
router.get('/', (req, res) => areaController.findAll(req, res));
router.get('/:id', validarUuidParam('id'), (req, res) =>
  areaController.findOne(req, res)
);

// 3. Creación y edición restringidas a Coordinador / Administrador del Centro
const soloAdminCentro = requerirRoles([
  RolUsuario.ADMIN_CENTRO,
  RolUsuario.SUPER_ADMIN,
]);

router.post('/', soloAdminCentro, (req, res) => areaController.create(req, res));
router.patch('/:id', validarUuidParam('id'), soloAdminCentro, (req, res) =>
  areaController.update(req, res)
);

export default router;
