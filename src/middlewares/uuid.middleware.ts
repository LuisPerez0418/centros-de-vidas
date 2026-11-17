import { Request, Response, NextFunction } from 'express';
import { esUuidValido } from '../utils/validators.utils';

// ============================================================================
// MIDDLEWARE DE VALIDACIÓN DEFENSIVA DE PARÁMETROS UUID
// ============================================================================

/**
 * Valida que el parámetro de ruta `req.params[paramName]` tenga un formato UUID válido.
 * Si no es válido, corta el flujo inmediatamente devolviendo HTTP 400 (Bad Request)
 * y evitando que Prisma arroje un error 500 al consultar columnas `@db.Uuid`.
 */
export function validarUuidParam(paramName = 'id') {
  return (req: Request, res: Response, next: NextFunction): void => {
    const valorParam = req.params[paramName];

    if (!valorParam || !esUuidValido(valorParam)) {
      res.status(400).json({
        ok: false,
        message: `Parámetro inválido: El identificador '${paramName}' proporcionado ("${valorParam ?? ''}") no tiene un formato UUID válido.`,
      });
      return;
    }

    next();
  };
}
