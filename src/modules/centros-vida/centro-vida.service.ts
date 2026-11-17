import { EstadoSuscripcion, RolUsuario } from '@prisma/client';
import prisma from '../../config/prisma';
import { hashearPassword } from '../../utils/auth.utils';

// ============================================================================
// SERVICIO DE CENTROS DE VIDA (GESTIÓN DE TENANT E INSTITUCIÓN)
// ============================================================================

export interface ActualizarMiCentroDTO {
  nombre?: string;
  municipio?: string;
  departamento?: string;
  direccion?: string;
  telefono?: string;
  email_contacto?: string;
}

export interface OnboardingCentroVidaDTO {
  nombre: string;
  nit: string;
  municipio?: string;
  departamento?: string;
  direccion?: string;
  telefono?: string;
  email_contacto?: string;
  admin_nombre_completo: string;
  admin_email: string;
  admin_documento: string;
  admin_password_temporal?: string;
}

export class CentroVidaError extends Error {
  public statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = 'CentroVidaError';
    this.statusCode = statusCode;
  }
}

export class CentroVidaService {
  /**
   * Obtiene la información institucional del Centro de Vida actual (`centro_vida_id` del JWT),
   * incluyendo indicadores rápidos de su operación.
   */
  async obtenerMiCentro(centroVidaId: string) {
    const centro = await prisma.centroVida.findUnique({
      where: { id: centroVidaId },
      include: {
        _count: {
          select: {
            adultos_mayores: true,
            usuarios: true,
            areas_atencion: true,
            periodos_mensuales: true,
          },
        },
      },
    });

    if (!centro) {
      throw new CentroVidaError('Centro de Vida no encontrado.', 404);
    }

    return centro;
  }

  /**
   * Permite al Administrador del Centro actualizar los datos de contacto de SU propia institución,
   * registrando el cambio en `AuditLog`.
   */
  async actualizarMiCentro(
    centroVidaId: string,
    usuarioId: string,
    data: ActualizarMiCentroDTO
  ) {
    const actual = await prisma.centroVida.findUnique({
      where: { id: centroVidaId },
    });

    if (!actual) {
      throw new CentroVidaError('Centro de Vida no encontrado.', 404);
    }

    return prisma.$transaction(async (tx) => {
      const actualizado = await tx.centroVida.update({
        where: { id: centroVidaId },
        data: {
          ...(data.nombre && { nombre: data.nombre.trim() }),
          ...(data.municipio !== undefined && { municipio: data.municipio?.trim() }),
          ...(data.departamento !== undefined && {
            departamento: data.departamento?.trim(),
          }),
          ...(data.direccion !== undefined && { direccion: data.direccion?.trim() }),
          ...(data.telefono !== undefined && { telefono: data.telefono?.trim() }),
          ...(data.email_contacto !== undefined && {
            email_contacto: data.email_contacto?.trim().toLowerCase(),
          }),
        },
      });

      await tx.auditLog.create({
        data: {
          centro_vida_id: centroVidaId,
          usuario_id: usuarioId,
          accion: 'ACTUALIZAR_CENTRO_VIDA',
          entidad_afectada: 'CentroVida',
          entidad_id: centroVidaId,
          datos_anteriores: {
            nombre: actual.nombre,
            municipio: actual.municipio,
            direccion: actual.direccion,
            telefono: actual.telefono,
          },
          datos_nuevos: {
            nombre: actualizado.nombre,
            municipio: actualizado.municipio,
            direccion: actualizado.direccion,
            telefono: actualizado.telefono,
          },
        },
      });

      return actualizado;
    });
  }

  /**
   * Onboarding Multi-tenant (Exclusivo `SUPER_ADMIN`):
   * Registra un nuevo Centro de Vida en el SaaS junto con sus 4 Áreas de Atención base
   * y su primer Usuario `ADMIN_CENTRO` dentro de una única transacción atómica (`$transaction`).
   */
  async registrarNuevoTenant(data: OnboardingCentroVidaDTO) {
    const nitLimpio = data.nit.trim();

    const existente = await prisma.centroVida.findUnique({
      where: { nit: nitLimpio },
    });

    if (existente) {
      throw new CentroVidaError(
        `Ya existe un Centro de Vida registrado con el NIT ${nitLimpio}.`,
        409
      );
    }

    const clavePlana =
      data.admin_password_temporal && data.admin_password_temporal.trim().length >= 8
        ? data.admin_password_temporal.trim()
        : data.admin_documento.trim();

    const passwordHash = await hashearPassword(clavePlana);

    return prisma.$transaction(async (tx) => {
      // 1. Crear el nuevo Centro de Vida (Tenant)
      const nuevoCentro = await tx.centroVida.create({
        data: {
          nombre: data.nombre.trim(),
          nit: nitLimpio,
          municipio: data.municipio?.trim(),
          departamento: data.departamento?.trim(),
          direccion: data.direccion?.trim(),
          telefono: data.telefono?.trim(),
          email_contacto: data.email_contacto?.trim().toLowerCase(),
          estado_suscripcion: EstadoSuscripcion.ACTIVA,
          activo: true,
        },
      });

      // 2. Crear catálogo inicial de 4 Áreas de Atención para el nuevo Centro de Vida
      const areasBase = [
        { nombre: 'Medicina', codigo: 'MED-01' },
        { nombre: 'Psicología', codigo: 'PSI-01' },
        { nombre: 'Nutrición', codigo: 'NUT-01' },
        { nombre: 'Trabajo Social', codigo: 'TSO-01' },
      ];

      const areasCreadas = await Promise.all(
        areasBase.map((area) =>
          tx.areaAtencion.create({
            data: {
              centro_vida_id: nuevoCentro.id,
              nombre: area.nombre,
              codigo: area.codigo,
              obligatoria_por_defecto: true,
              activa: true,
            },
          })
        )
      );

      // 3. Crear usuario Administrador inicial del nuevo Centro de Vida
      const adminUsuario = await tx.usuario.create({
        data: {
          centro_vida_id: nuevoCentro.id,
          nombre_completo: data.admin_nombre_completo.trim(),
          email: data.admin_email.trim().toLowerCase(),
          documento: data.admin_documento.trim(),
          password_hash: passwordHash,
          rol: RolUsuario.ADMIN_CENTRO,
          activo: true,
          areas_asignadas: {
            connect: areasCreadas.map((a) => ({ id: a.id })),
          },
        },
        select: {
          id: true,
          nombre_completo: true,
          email: true,
          documento: true,
          rol: true,
        },
      });

      return {
        centro_vida: nuevoCentro,
        admin_inicial: adminUsuario,
        areas_creadas: areasCreadas.length,
      };
    });
  }
}

export const centroVidaService = new CentroVidaService();
