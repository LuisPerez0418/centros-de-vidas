import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { RolUsuario } from '@prisma/client';

// ============================================================================
// UTILIDADES DE SEGURIDAD Y CRIPTOGRAFÍA (BCRYPT + JWT MULTI-TENANT)
// ============================================================================

const SALT_ROUNDS = 12;

export interface JwtPayloadMultiTenant {
  usuarioId: string;
  rol: RolUsuario;
  centro_vida_id: string;
}

/**
 * Obtiene la clave secreta JWT desde las variables de entorno de forma defensiva.
 */
function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.trim().length < 16) {
    throw new Error(
      'Configuración insegura: JWT_SECRET no está definido o es demasiado corto en las variables de entorno.'
    );
  }
  return secret;
}

/**
 * Genera un hash seguro de la contraseña utilizando bcrypt con 12 rondas de sal.
 */
export async function hashearPassword(passwordPlano: string): Promise<string> {
  return bcrypt.hash(passwordPlano, SALT_ROUNDS);
}

/**
 * Compara una contraseña en texto plano contra un hash almacenado.
 */
export async function compararPassword(
  passwordPlano: string,
  passwordHash: string
): Promise<boolean> {
  return bcrypt.compare(passwordPlano, passwordHash);
}

/**
 * Firma un token JWT incluyendo obligatoriamente `usuarioId`, `rol` y `centro_vida_id`.
 */
export function firmarTokenJwt(payload: JwtPayloadMultiTenant): string {
  const secret = getJwtSecret();
  const expiresIn = (process.env.JWT_EXPIRES_IN || '8h') as SignOptions['expiresIn'];

  return jwt.sign(
    {
      usuarioId: payload.usuarioId,
      rol: payload.rol,
      centro_vida_id: payload.centro_vida_id,
    },
    secret,
    { expiresIn }
  );
}

/**
 * Verifica y decodifica un token JWT asegurando que contenga el contexto Multi-tenant.
 */
export function verificarTokenJwt(token: string): JwtPayloadMultiTenant {
  const secret = getJwtSecret();
  const decoded = jwt.verify(token, secret) as JwtPayloadMultiTenant;

  if (!decoded.usuarioId || !decoded.rol || !decoded.centro_vida_id) {
    throw new Error('Token JWT inválido: faltan claims obligatorios de aislamiento Multi-tenant.');
  }

  return {
    usuarioId: decoded.usuarioId,
    rol: decoded.rol,
    centro_vida_id: decoded.centro_vida_id,
  };
}
