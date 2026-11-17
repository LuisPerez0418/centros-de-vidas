import { Request, Response, NextFunction } from 'express';
import { RolUsuario } from '@prisma/client';

// ============================================================================
// MIDDLEWARE DE AUTORIZACIÓN BASADA EN ROLES (RBAC)
// ============================================================================

/**
 * Verifica si el rol del usuario autenticado (previamente inyectado en `req.rol`)
 * está incluido dentro de la lista de `rolesPermitidos`.
 * Si no tiene permiso, retorna HTTP 403 (Forbidden).
 */
export function requerirRoles(rolesPermitidos: RolUsuario[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      if (!req.rol || !req.usuarioId || !req.centro_vida_id) {
        res.status(401).json({
          ok: false,
          message: 'No autenticado: Debe validar su sesión antes de verificar permisos.',
        });
        return;
      }

      if (!rolesPermitidos.includes(req.rol)) {
        res.status(403).json({
          ok: false,
          message: 'Acceso denegado: Su rol no tiene permisos para realizar esta acción.',
        });
        return;
      }

      next();
    } catch (error) {
      res.status(500).json({
        ok: false,
        message: 'Error interno al verificar permisos de rol.',
      });
    }
  };
}
