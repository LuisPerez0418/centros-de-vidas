import { RolUsuario } from '@prisma/client';
import prisma from '../../config/prisma';
import { hashearPassword } from '../../utils/auth.utils';

// ============================================================================
// SERVICIO DE USUARIOS / PROFESIONALES (MULTI-TENANT + RBAC)
// ============================================================================

export interface CrearUsuarioDTO {
  nombre_completo: string;
  email: string;
  documento: string;
  tarjeta_profesional?: string;
  rol?: RolUsuario;
  password_temporal?: string; // Si no se envía, se usa el documento como clave inicial y se hashea
  areas_ids?: string[];       // IDs de AreaAtencion que pertenecen al mismo Centro de Vida
}

export interface ActualizarUsuarioDTO {
  nombre_completo?: string;
  email?: string;
  documento?: string;
  tarjeta_profesional?: string;
  rol?: RolUsuario;
  areas_ids?: string[];
}

export class UsuarioError extends Error {
  public statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = 'UsuarioError';
    this.statusCode = statusCode;
  }
}

// Selección segura que EXCLUYE estrictamente `password_hash` en todas las respuestas
const SELECT_USUARIO_SEGURO = {
  id: true,
  centro_vida_id: true,
  nombre_completo: true,
  email: true,
  documento: true,
  tarjeta_profesional: true,
  rol: true,
  activo: true,
  ultimo_acceso: true,
  created_at: true,
  updated_at: true,
  areas_asignadas: {
    select: {
      id: true,
      nombre: true,
      codigo: true,
      activa: true,
    },
  },
} as const;

export class UsuariosService {
  /**
   * Registra un nuevo Profesional o Administrador en el Centro de Vida.
   * - Verifica unicidad de `documento` y `email` dentro del mismo `centro_vida_id`.
   * - Valida que las áreas asignadas pertenezcan exclusivamente al mismo `centro_vida_id`.
   * - Genera y hashea la contraseña temporal con bcrypt (salt 12) antes de persistir.
   */
  async create(centroVidaId: string, data: CrearUsuarioDTO) {
    const documentoLimpio = data.documento.trim();
    const emailLimpio = data.email.trim().toLowerCase();

    // 1. Verificar que no exista documento o email duplicado en ESTE Centro de Vida
    const usuarioExistente = await prisma.usuario.findFirst({
      where: {
        centro_vida_id: centroVidaId,
        OR: [{ documento: documentoLimpio }, { email: emailLimpio }],
      },
      select: { id: true, documento: true, email: true },
    });

    if (usuarioExistente) {
      const campoDuplicado =
        usuarioExistente.documento === documentoLimpio ? 'documento' : 'correo electrónico';
      throw new UsuarioError(
        `Ya existe un usuario registrado con ese ${campoDuplicado} en este Centro de Vida.`,
        409
      );
    }

    // 2. Si se envían áreas de atención, verificar que TODAS pertenezcan al mismo `centro_vida_id`
    let areasConectar: { id: string }[] = [];
    if (Array.isArray(data.areas_ids) && data.areas_ids.length > 0) {
      const areasIdsUnicos = Array.from(new Set(data.areas_ids));
      const areasValidas = await prisma.areaAtencion.findMany({
        where: {
          id: { in: areasIdsUnicos },
          centro_vida_id: centroVidaId,
        },
        select: { id: true },
      });

      if (areasValidas.length !== areasIdsUnicos.length) {
        throw new UsuarioError(
          'Una o más áreas de atención especificadas no existen o no pertenecen a este Centro de Vida.',
          400
        );
      }

      areasConectar = areasValidas.map((area) => ({ id: area.id }));
    }

    // 3. Generar contraseña temporal (usa `password_temporal` o `documento` por defecto) y hashearla
    const claveInicialPlana =
      data.password_temporal && data.password_temporal.trim().length >= 6
        ? data.password_temporal.trim()
        : documentoLimpio;

    const passwordHash = await hashearPassword(claveInicialPlana);

    // 4. Crear usuario con aislamiento Multi-tenant y selección segura (sin password_hash)
    return prisma.usuario.create({
      data: {
        centro_vida_id: centroVidaId,
        nombre_completo: data.nombre_completo.trim(),
        email: emailLimpio,
        documento: documentoLimpio,
        password_hash: passwordHash,
        tarjeta_profesional: data.tarjeta_profesional?.trim(),
        rol: data.rol ?? RolUsuario.PROFESIONAL,
        activo: true,
        ...(areasConectar.length > 0 && {
          areas_asignadas: {
            connect: areasConectar,
          },
        }),
      },
      select: SELECT_USUARIO_SEGURO,
    });
  }

  /**
   * Lista todos los usuarios/profesionales del Centro de Vida sin exponer `password_hash`.
   */
  async findAll(centroVidaId: string, soloActivos = false) {
    return prisma.usuario.findMany({
      where: {
        centro_vida_id: centroVidaId,
        ...(soloActivos ? { activo: true } : {}),
      },
      select: SELECT_USUARIO_SEGURO,
      orderBy: { nombre_completo: 'asc' },
    });
  }

  /**
   * Obtiene un usuario por su ID verificando que pertenezca al mismo `centro_vida_id`.
   */
  async findOne(centroVidaId: string, usuarioId: string) {
    const usuario = await prisma.usuario.findFirst({
      where: {
        id: usuarioId,
        centro_vida_id: centroVidaId,
      },
      select: SELECT_USUARIO_SEGURO,
    });

    if (!usuario) {
      throw new UsuarioError('Usuario no encontrado en este Centro de Vida.', 404);
    }

    return usuario;
  }

  /**
   * Actualiza los datos o áreas de un profesional dentro del mismo `centro_vida_id`.
   * Incluye validación previa de colisión de `email` y `documento` (HTTP 409).
   */
  async update(centroVidaId: string, usuarioId: string, data: ActualizarUsuarioDTO) {
    const actual = await this.findOne(centroVidaId, usuarioId);

    const nuevoEmail = data.email?.trim().toLowerCase();
    const nuevoDocumento = data.documento?.trim();

    // 1. Validar colisión de email o documento con otros usuarios del MISMO Centro de Vida
    const condicionesColision: Array<{ email?: string; documento?: string }> = [];
    if (nuevoEmail && nuevoEmail !== actual.email) {
      condicionesColision.push({ email: nuevoEmail });
    }
    if (nuevoDocumento && nuevoDocumento !== actual.documento) {
      condicionesColision.push({ documento: nuevoDocumento });
    }

    if (condicionesColision.length > 0) {
      const colision = await prisma.usuario.findFirst({
        where: {
          centro_vida_id: centroVidaId,
          id: { not: usuarioId },
          OR: condicionesColision,
        },
        select: { id: true, email: true, documento: true },
      });

      if (colision) {
        const campoEnConflicto =
          nuevoDocumento && colision.documento === nuevoDocumento
            ? 'documento'
            : 'correo electrónico';
        throw new UsuarioError(
          `Otro usuario en este Centro de Vida ya tiene asignado ese ${campoEnConflicto}.`,
          409
        );
      }
    }

    // 2. Validar áreas si se envían en la actualización
    let areasSet: { id: string }[] | undefined;
    if (Array.isArray(data.areas_ids)) {
      const areasIdsUnicos = Array.from(new Set(data.areas_ids));
      const areasValidas = await prisma.areaAtencion.findMany({
        where: {
          id: { in: areasIdsUnicos },
          centro_vida_id: centroVidaId,
        },
        select: { id: true },
      });

      if (areasValidas.length !== areasIdsUnicos.length) {
        throw new UsuarioError(
          'Una o más áreas de atención no pertenecen a este Centro de Vida.',
          400
        );
      }

      areasSet = areasValidas.map((a) => ({ id: a.id }));
    }

    // 3. Actualizar el usuario
    return prisma.usuario.update({
      where: {
        id: usuarioId,
      },
      data: {
        ...(data.nombre_completo && { nombre_completo: data.nombre_completo.trim() }),
        ...(nuevoEmail && { email: nuevoEmail }),
        ...(nuevoDocumento && { documento: nuevoDocumento }),
        ...(data.tarjeta_profesional !== undefined && {
          tarjeta_profesional: data.tarjeta_profesional?.trim(),
        }),
        ...(data.rol && { rol: data.rol }),
        ...(areasSet !== undefined && {
          areas_asignadas: {
            set: areasSet,
          },
        }),
      },
      select: SELECT_USUARIO_SEGURO,
    });
  }

  /**
   * Suspende o reactiva un profesional (Soft Delete: cambia `activo` a `false` o `true`).
   * NUNCA utiliza `.delete()` para preservar la integridad histórica de valoraciones y auditorías.
   */
  async cambiarEstadoActivo(
    centroVidaId: string,
    usuarioIdObjetivo: string,
    usuarioIdEjecutor: string,
    activo: boolean
  ) {
    if (usuarioIdObjetivo === usuarioIdEjecutor && !activo) {
      throw new UsuarioError(
        'Operación no permitida: No puede desactivar su propia cuenta de administrador.',
        400
      );
    }

    // 1. Verificar que el profesional pertenezca al mismo Centro de Vida
    await this.findOne(centroVidaId, usuarioIdObjetivo);

    // 2. Aplicar Soft Delete filtrando estrictamente por `id` + `centro_vida_id`
    await prisma.usuario.updateMany({
      where: {
        id: usuarioIdObjetivo,
        centro_vida_id: centroVidaId,
      },
      data: {
        activo,
      },
    });

    return this.findOne(centroVidaId, usuarioIdObjetivo);
  }
}

export const usuariosService = new UsuariosService();
