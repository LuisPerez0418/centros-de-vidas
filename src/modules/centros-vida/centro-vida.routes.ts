import { Router } from 'express';
import { RolUsuario } from '@prisma/client';
import { centroVidaController } from './centro-vida.controller';
import { verificarToken } from '../../middlewares/auth.middleware';
import { requerirRoles } from '../../middlewares/role.middleware';

// ============================================================================
// RUTAS DE CENTROS DE VIDA (/api/v1/centros-vida)
// ============================================================================

const router = Router();

// 1. Todas las rutas exigen sesión JWT válida
router.use(verificarToken);

// Consultar datos del Centro de Vida actual (todos los roles autenticados del centro)
router.get('/mi-centro', (req, res) =>
  centroVidaController.obtenerMiCentro(req, res)
);

// Actualizar datos del propio Centro de Vida (Solo Coordinador/Admin del Centro o SuperAdmin)
router.patch(
  '/mi-centro',
  requerirRoles([RolUsuario.ADMIN_CENTRO, RolUsuario.SUPER_ADMIN]),
  (req, res) => centroVidaController.actualizarMiCentro(req, res)
);

// Onboarding de nuevas instituciones en el SaaS (Exclusivo SUPER_ADMIN)
router.post(
  '/onboarding',
  requerirRoles([RolUsuario.SUPER_ADMIN]),
  (req, res) => centroVidaController.registrarNuevoTenant(req, res)
);

export default router;
