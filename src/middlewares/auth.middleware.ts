import { Request, Response, NextFunction } from 'express';
import { RolUsuario } from '@prisma/client';
import { verificarTokenJwt } from '../utils/auth.utils';

// ============================================================================
// EXTENSIÓN DE TIPOS DE EXPRESS PARA CONTEXTO MULTI-TENANT
// ============================================================================
declare global {
  namespace Express {
    interface Request {
      usuarioId?: string;
      rol?: RolUsuario;
      centro_vida_id?: string;
    }
  }
}

/**
 * Middleware `verificarToken`:
 * Extrae y valida el token Bearer del header Authorization.
 * Inyecta `usuarioId`, `rol` y `centro_vida_id` en `req` para garantizar
 * el aislamiento estricto de datos (Multi-tenant) en todos los controladores.
 */
export function verificarToken(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        ok: false,
        message: 'No autorizado: Token de autenticación no proporcionado o formato inválido.',
      });
      return;
    }

    const token = authHeader.split(' ')[1];

    if (!token) {
      res.status(401).json({
        ok: false,
        message: 'No autorizado: Token vacío.',
      });
      return;
    }

    const payload = verificarTokenJwt(token);

    // Inyección obligatoria del contexto de seguridad y tenant en la petición
    req.usuarioId = payload.usuarioId;
    req.rol = payload.rol;
    req.centro_vida_id = payload.centro_vida_id;

    next();
  } catch (error) {
    res.status(401).json({
      ok: false,
      message: 'No autorizado: Token inválido o expirado.',
    });
  }
}
