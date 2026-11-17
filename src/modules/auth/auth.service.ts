import prisma from '../../config/prisma';
import {
  compararPassword,
  firmarTokenJwt,
  hashearPassword,
} from '../../utils/auth.utils';

// ============================================================================
// SERVICIO DE AUTENTICACIÓN, PERFIL Y CAMBIO DE CONTRASEÑA (MULTI-TENANT)
// ============================================================================

export interface LoginInput {
  documento: string;
  password: string;
  centro_vida_id?: string; // Opcional si la cédula es única, o requerido cuando un profesional trabaja en varios centros
}

export class AuthError extends Error {
  public statusCode: number;

  constructor(message: string, statusCode = 401) {
    super(message);
    this.name = 'AuthError';
    this.statusCode = statusCode;
  }
}

export class AuthService {
  /**
   * Autentica a un usuario por su documento (cédula) y contraseña.
   * Verifica que tanto el usuario como su Centro de Vida estén activos.
   * Nunca retorna `password_hash`.
   */
  async login(input: LoginInput) {
    const documentoLimpio = input.documento.trim();

    // 1. Buscar el usuario filtrando por documento (y centro_vida_id si se especifica)
    const usuario = await prisma.usuario.findFirst({
      where: {
        documento: documentoLimpio,
        ...(input.centro_vida_id ? { centro_vida_id: input.centro_vida_id } : {}),
      },
      include: {
        centro_vida: {
          select: {
            id: true,
            nombre: true,
            nit: true,
            activo: true,
            estado_suscripcion: true,
          },
        },
        areas_asignadas: {
          where: { activa: true },
          select: {
            id: true,
            nombre: true,
            codigo: true,
          },
        },
      },
    });

    // Mensaje genérico para evitar enumeración de usuarios por fuerza bruta
    if (!usuario) {
      throw new AuthError('Credenciales inválidas.', 401);
    }

    // 2. Comparar contraseña contra el hash bcrypt
    const passwordValido = await compararPassword(input.password, usuario.password_hash);
    if (!passwordValido) {
      throw new AuthError('Credenciales inválidas.', 401);
    }

    // 3. Verificar que el usuario esté activo
    if (!usuario.activo) {
      throw new AuthError(
        'Su cuenta de usuario se encuentra inactiva. Contacte al administrador del Centro de Vida.',
        403
      );
    }

    // 4. Verificar que la institución (Tenant) esté activa y con suscripción válida
    if (
      !usuario.centro_vida.activo ||
      usuario.centro_vida.estado_suscripcion === 'SUSPENDIDA' ||
      usuario.centro_vida.estado_suscripcion === 'CANCELADA'
    ) {
      throw new AuthError(
        'El Centro de Vida asociado se encuentra inactivo o con suscripción suspendida.',
        403
      );
    }

    // 5. Registrar fecha de último acceso (aislado por centro_vida_id)
    await prisma.usuario.updateMany({
      where: {
        id: usuario.id,
        centro_vida_id: usuario.centro_vida_id,
      },
      data: {
        ultimo_acceso: new Date(),
      },
    });

    // 6. Firmar JWT con el contexto Multi-tenant obligatorio
    const token = firmarTokenJwt({
      usuarioId: usuario.id,
      rol: usuario.rol,
      centro_vida_id: usuario.centro_vida_id,
    });

    // 7. Retornar solo datos seguros (SIN password_hash)
    return {
      token,
      usuario: {
        id: usuario.id,
        centro_vida_id: usuario.centro_vida_id,
        nombre_completo: usuario.nombre_completo,
        email: usuario.email,
        documento: usuario.documento,
        tarjeta_profesional: usuario.tarjeta_profesional,
        rol: usuario.rol,
        centro_vida: {
          id: usuario.centro_vida.id,
          nombre: usuario.centro_vida.nombre,
          nit: usuario.centro_vida.nit,
        },
        areas_asignadas: usuario.areas_asignadas,
      },
    };
  }

  /**
   * Permite al usuario autenticado cambiar su propia contraseña (por ejemplo, su clave temporal).
   * - Verifica que pertenezca al `centro_vida_id` y esté activo.
   * - Verifica `passwordActual` contra `password_hash` con bcrypt.
   * - Hashea `passwordNueva` (12 salt rounds), actualiza y registra el evento en `AuditLog`.
   */
  async cambiarPasswordPropia(
    usuarioId: string,
    centroVidaId: string,
    passwordActual: string,
    passwordNueva: string
  ): Promise<void> {
    if (!passwordNueva || passwordNueva.trim().length < 8) {
      throw new AuthError(
        'La nueva contraseña debe tener al menos 8 caracteres.',
        400
      );
    }

    if (passwordActual === passwordNueva) {
      throw new AuthError(
        'La nueva contraseña debe ser diferente a la contraseña actual.',
        400
      );
    }

    // 1. Obtener el usuario dentro de su Centro de Vida
    const usuario = await prisma.usuario.findFirst({
      where: {
        id: usuarioId,
        centro_vida_id: centroVidaId,
        activo: true,
      },
      select: {
        id: true,
        password_hash: true,
      },
    });

    if (!usuario) {
      throw new AuthError(
        'Usuario no encontrado o inactivo en este Centro de Vida.',
        404
      );
    }

    // 2. Verificar que la contraseña actual coincida
    const coincideActual = await compararPassword(
      passwordActual,
      usuario.password_hash
    );

    if (!coincideActual) {
      throw new AuthError('La contraseña actual es incorrecta.', 400);
    }

    // 3. Hashear la nueva contraseña con bcrypt (salt 12)
    const nuevoPasswordHash = await hashearPassword(passwordNueva);

    // 4. Actualizar contraseña y registrar evento en AuditLog dentro de una transacción
    await prisma.$transaction(async (tx) => {
      await tx.usuario.updateMany({
        where: {
          id: usuarioId,
          centro_vida_id: centroVidaId,
        },
        data: {
          password_hash: nuevoPasswordHash,
        },
      });

      await tx.auditLog.create({
        data: {
          centro_vida_id: centroVidaId,
          usuario_id: usuarioId,
          accion: 'CAMBIAR_PASSWORD_PROPIA',
          entidad_afectada: 'Usuario',
          entidad_id: usuarioId,
          datos_nuevos: {
            mensaje: 'Actualización de contraseña realizada por el titular de la cuenta.',
          },
        },
      });
    });
  }

  /**
   * Obtiene el perfil completo del usuario autenticado (sin `password_hash`)
   * incluyendo su Centro de Vida y sus Áreas de Atención asignadas.
   */
  async obtenerPerfilPropio(usuarioId: string, centroVidaId: string) {
    const usuario = await prisma.usuario.findFirst({
      where: {
        id: usuarioId,
        centro_vida_id: centroVidaId,
        activo: true,
      },
      select: {
        id: true,
        centro_vida_id: true,
        nombre_completo: true,
        email: true,
        documento: true,
        tarjeta_profesional: true,
        rol: true,
        ultimo_acceso: true,
        centro_vida: {
          select: {
            id: true,
            nombre: true,
            nit: true,
            municipio: true,
            departamento: true,
            estado_suscripcion: true,
          },
        },
        areas_asignadas: {
          where: { activa: true },
          select: {
            id: true,
            nombre: true,
            codigo: true,
          },
        },
      },
    });

    if (!usuario) {
      throw new AuthError('Sesión inválida o usuario inactivo.', 401);
    }

    return usuario;
  }
}

export const authService = new AuthService();
