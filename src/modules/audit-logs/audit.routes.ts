import { Router } from 'express';
import { RolUsuario } from '@prisma/client';
import { auditController } from './audit.controller';
import { verificarToken } from '../../middlewares/auth.middleware';
import { requerirRoles } from '../../middlewares/role.middleware';

// ============================================================================
// RUTAS DE AUDITORÍA (/api/v1/audit-logs)
// ============================================================================

const router = Router();

// 1. Exigir sesión válida y contexto Multi-tenant
router.use(verificarToken);

// 2. Restringido exclusivamente al Coordinador / Administrador del Centro
const soloAdminCentro = requerirRoles([
  RolUsuario.ADMIN_CENTRO,
  RolUsuario.SUPER_ADMIN,
]);

router.get('/', soloAdminCentro, (req, res) => auditController.findAll(req, res));

export default router;
