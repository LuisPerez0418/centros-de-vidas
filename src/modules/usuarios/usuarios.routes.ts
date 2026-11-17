import { Router } from 'express';
import { RolUsuario } from '@prisma/client';
import { usuariosController } from './usuarios.controller';
import { verificarToken } from '../../middlewares/auth.middleware';
import { requerirRoles } from '../../middlewares/role.middleware';
import { validarUuidParam } from '../../middlewares/uuid.middleware';

// ============================================================================
// RUTAS DE USUARIOS / PROFESIONALES (/api/v1/usuarios)
// ============================================================================

const router = Router();

// 1. Todas las rutas requieren JWT válido y contexto Multi-tenant (`centro_vida_id`)
router.use(verificarToken);

// 2. Restricción RBAC: SOLO el Administrador del Centro (o Super Admin) puede gestionar usuarios
const soloAdminCentro = requerirRoles([
  RolUsuario.ADMIN_CENTRO,
  RolUsuario.SUPER_ADMIN,
]);

router.get('/', soloAdminCentro, (req, res) =>
  usuariosController.findAll(req, res)
);

router.get('/:id', validarUuidParam('id'), soloAdminCentro, (req, res) =>
  usuariosController.findOne(req, res)
);

router.post('/', soloAdminCentro, (req, res) =>
  usuariosController.create(req, res)
);

router.patch('/:id', validarUuidParam('id'), soloAdminCentro, (req, res) =>
  usuariosController.update(req, res)
);

router.patch(
  '/:id/suspender',
  validarUuidParam('id'),
  soloAdminCentro,
  (req, res) => usuariosController.suspender(req, res)
);

export default router;
