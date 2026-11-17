import { Router } from 'express';
import { RolUsuario } from '@prisma/client';
import { adultosController } from './adultos.controller';
import { verificarToken } from '../../middlewares/auth.middleware';
import { requerirRoles } from '../../middlewares/role.middleware';
import { validarUuidParam } from '../../middlewares/uuid.middleware';

// ============================================================================
// RUTAS DE ADULTOS MAYORES (/api/v1/adultos-mayores)
// ============================================================================

const router = Router();

// Todas las rutas de este módulo exigen sesión válida y aislamiento Multi-tenant
router.use(verificarToken);

// Listar y consultar adultos mayores del centro (disponible para todos los roles autenticados del centro)
router.get('/', (req, res) => adultosController.findAll(req, res));
router.get('/:id', validarUuidParam('id'), (req, res) =>
  adultosController.findOne(req, res)
);

// Crear y actualizar adultos mayores (Administradores, Profesionales y Auxiliares del centro)
router.post(
  '/',
  requerirRoles([
    RolUsuario.SUPER_ADMIN,
    RolUsuario.ADMIN_CENTRO,
    RolUsuario.PROFESIONAL,
    RolUsuario.AUXILIAR,
  ]),
  (req, res) => adultosController.create(req, res)
);

router.patch(
  '/:id',
  validarUuidParam('id'),
  requerirRoles([
    RolUsuario.SUPER_ADMIN,
    RolUsuario.ADMIN_CENTRO,
    RolUsuario.PROFESIONAL,
  ]),
  (req, res) => adultosController.update(req, res)
);

export default router;
