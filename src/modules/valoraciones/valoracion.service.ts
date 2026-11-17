import { EstadoPeriodo, EstadoValoracion, Prisma, RolUsuario } from '@prisma/client';
import prisma from '../../config/prisma';

// ============================================================================
// SERVICIO DE VALORACIONES CLÍNICAS (MULTI-TENANT + TRANSACCIONAL + RBAC ÁREA)
// ============================================================================

export interface GuardarBorradorValoracionDTO {
  adulto_mayor_id: string;
  area_atencion_id: string;
  periodo_mensual_id: string;
  datos_clinicos: Record<string, unknown>; // Payload flexible JSONB por especialidad
  diagnostico?: string;
  recomendaciones?: string;
}

export class ValoracionError extends Error {
  public statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = 'ValoracionError';
    this.statusCode = statusCode;
  }
}

export class ValoracionService {
  /**
   * Método "Verificar Duplicidad":
   * Valida que NO exista ya una valoración en estado FINALIZADA para la combinación
   * (centro_vida_id + adulto_mayor_id + area_atencion_id + periodo_mensual_id).
   * Acepta un cliente transaccional `tx` para blindar contra condiciones de carrera.
   */
  async verificarDuplicidadYEstado(
    centroVidaId: string,
    adultoMayorId: string,
    areaAtencionId: string,
    periodoMensualId: string,
    tx: Prisma.TransactionClient = prisma
  ) {
    const valoracionExistente = await tx.valoracion.findFirst({
      where: {
        centro_vida_id: centroVidaId,
        adulto_mayor_id: adultoMayorId,
        area_atencion_id: areaAtencionId,
        periodo_mensual_id: periodoMensualId,
      },
      select: {
        id: true,
        estado: true,
        profesional_id: true,
        fecha_finalizacion: true,
      },
    });

    if (
      valoracionExistente &&
      valoracionExistente.estado === EstadoValoracion.FINALIZADA
    ) {
      throw new ValoracionError(
        'Acción bloqueada: Ya existe una valoración FINALIZADA para este adulto mayor en esta área y período mensual. Las valoraciones finalizadas son inmutables.',
        400
      );
    }

    return valoracionExistente;
  }

  /**
   * Consulta una valoración clínica específica por su ID garantizando aislamiento por `centro_vida_id`.
   */
  async obtenerPorId(centroVidaId: string, valoracionId: string) {
    const valoracion = await prisma.valoracion.findFirst({
      where: {
        id: valoracionId,
        centro_vida_id: centroVidaId,
      },
      include: {
        adulto_mayor: {
          select: {
            id: true,
            tipo_documento: true,
            numero_documento: true,
            nombres: true,
            apellidos: true,
          },
        },
        profesional: {
          select: {
            id: true,
            nombre_completo: true,
            tarjeta_profesional: true,
            rol: true,
          },
        },
        area_atencion: {
          select: {
            id: true,
            nombre: true,
            codigo: true,
          },
        },
        periodo_mensual: {
          select: {
            id: true,
            anio_mes: true,
            estado: true,
          },
        },
      },
    });

    if (!valoracion) {
      throw new ValoracionError(
        'Valoración clínica no encontrada en este Centro de Vida.',
        404
      );
    }

    return valoracion;
  }

  /**
   * Lista todas las valoraciones clínicas de un Adulto Mayor en un Período Mensual específico,
   * garantizando aislamiento estricto por `centro_vida_id`.
   */
  async listarPorAdultoYPeriodo(
    centroVidaId: string,
    adultoMayorId: string,
    periodoMensualId: string
  ) {
    return prisma.valoracion.findMany({
      where: {
        centro_vida_id: centroVidaId,
        adulto_mayor_id: adultoMayorId,
        periodo_mensual_id: periodoMensualId,
      },
      include: {
        area_atencion: {
          select: {
            id: true,
            nombre: true,
            codigo: true,
          },
        },
        profesional: {
          select: {
            id: true,
            nombre_completo: true,
            tarjeta_profesional: true,
          },
        },
      },
      orderBy: {
        area_atencion: {
          nombre: 'asc',
        },
      },
    });
  }

  /**
   * Método "Guardar Borrador":
   * - Ejecuta `verificarDuplicidadYEstado` DENTRO de `prisma.$transaction` para evitar condiciones de carrera.
   * - Verifica que el usuario autenticado tenga asignada el `area_atencion_id` (un psicólogo no puede guardar notas de medicina).
   * - Verifica pertenencia estricta de todas las entidades al `centro_vida_id`.
   * - Crea o actualiza la valoración manteniendo su estado en `BORRADOR`.
   */
  async guardarBorrador(
    centroVidaId: string,
    profesionalId: string,
    data: GuardarBorradorValoracionDTO
  ) {
    return prisma.$transaction(async (tx) => {
      // 1. Verificar duplicidad e inmutabilidad DENTRO de la transacción (lanza HTTP 400 si ya está FINALIZADA)
      await this.verificarDuplicidadYEstado(
        centroVidaId,
        data.adulto_mayor_id,
        data.area_atencion_id,
        data.periodo_mensual_id,
        tx
      );

      // 2. Validar que el Profesional exista en el Centro de Vida, esté activo y tenga asignada esta Área de Atención
      const profesional = await tx.usuario.findFirst({
        where: {
          id: profesionalId,
          centro_vida_id: centroVidaId,
          activo: true,
        },
        select: {
          id: true,
          rol: true,
          areas_asignadas: {
            where: {
              id: data.area_atencion_id,
              centro_vida_id: centroVidaId,
              activa: true,
            },
            select: { id: true, nombre: true },
          },
        },
      });

      if (!profesional) {
        throw new ValoracionError(
          'El profesional autenticado no existe o no se encuentra activo en este Centro de Vida.',
          403
        );
      }

      // Regla estricta de especialidad clínica: el profesional debe tener asignada el área que está valorando
      const tieneAreaAsignada = profesional.areas_asignadas.length > 0;
      if (
        !tieneAreaAsignada &&
        profesional.rol !== RolUsuario.SUPER_ADMIN
      ) {
        throw new ValoracionError(
          'Acceso denegado por especialidad: Usted no tiene asignada esta Área de Atención para registrar valoraciones clínicas.',
          403
        );
      }

      // 3. Validar pertenencia Multi-tenant del Adulto Mayor
      const adulto = await tx.adultoMayor.findFirst({
        where: {
          id: data.adulto_mayor_id,
          centro_vida_id: centroVidaId,
        },
        select: { id: true, estado: true },
      });

      if (!adulto) {
        throw new ValoracionError(
          'El adulto mayor especificado no pertenece a este Centro de Vida.',
          404
        );
      }

      // 4. Validar pertenencia Multi-tenant del Área de Atención
      const area = await tx.areaAtencion.findFirst({
        where: {
          id: data.area_atencion_id,
          centro_vida_id: centroVidaId,
          activa: true,
        },
        select: { id: true, nombre: true },
      });

      if (!area) {
        throw new ValoracionError(
          'El área de atención especificada no existe o está inactiva en este Centro de Vida.',
          404
        );
      }

      // 5. Validar pertenencia Multi-tenant y apertura del Período Mensual
      const periodo = await tx.periodoMensual.findFirst({
        where: {
          id: data.periodo_mensual_id,
          centro_vida_id: centroVidaId,
        },
        select: { id: true, anio_mes: true, estado: true },
      });

      if (!periodo) {
        throw new ValoracionError(
          'El período mensual especificado no pertenece a este Centro de Vida.',
          404
        );
      }

      if (periodo.estado !== EstadoPeriodo.ABIERTO) {
        throw new ValoracionError(
          `El período mensual ${periodo.anio_mes} está CERRADO y no permite registrar ni editar valoraciones.`,
          400
        );
      }

      // 6. Buscar si existe un registro en PlanAtencion para vincularlo automáticamente
      const planAsociado = await tx.planAtencion.findFirst({
        where: {
          centro_vida_id: centroVidaId,
          adulto_mayor_id: data.adulto_mayor_id,
          area_atencion_id: data.area_atencion_id,
          periodo_mensual_id: data.periodo_mensual_id,
        },
        select: { id: true },
      });

      const datosClinicosJson = data.datos_clinicos as Prisma.InputJsonValue;

      // 7. Crear o actualizar la valoración en estado BORRADOR
      return tx.valoracion.upsert({
        where: {
          uq_valoracion_adulto_area_periodo: {
            centro_vida_id: centroVidaId,
            adulto_mayor_id: data.adulto_mayor_id,
            area_atencion_id: data.area_atencion_id,
            periodo_mensual_id: data.periodo_mensual_id,
          },
        },
        update: {
          profesional_id: profesionalId,
          datos_clinicos: datosClinicosJson,
          diagnostico: data.diagnostico?.trim(),
          recomendaciones: data.recomendaciones?.trim(),
          estado: EstadoValoracion.BORRADOR,
          ...(planAsociado && { plan_atencion_id: planAsociado.id }),
        },
        create: {
          centro_vida_id: centroVidaId,
          adulto_mayor_id: data.adulto_mayor_id,
          profesional_id: profesionalId,
          area_atencion_id: data.area_atencion_id,
          periodo_mensual_id: data.periodo_mensual_id,
          plan_atencion_id: planAsociado?.id ?? null,
          datos_clinicos: datosClinicosJson,
          diagnostico: data.diagnostico?.trim(),
          recomendaciones: data.recomendaciones?.trim(),
          estado: EstadoValoracion.BORRADOR,
        },
        include: {
          adulto_mayor: {
            select: { id: true, numero_documento: true, nombres: true, apellidos: true },
          },
          area_atencion: {
            select: { id: true, nombre: true },
          },
          periodo_mensual: {
            select: { id: true, anio_mes: true },
          },
        },
      });
    });
  }

  /**
   * Método "Finalizar Valoración":
   * - Cambia el estado de la valoración a `FINALIZADA`.
   * - Si ya estaba `FINALIZADA`, lanza error HTTP 400 impidiendo su re-edición.
   * - Verifica que el usuario tenga asignada el área de la valoración.
   * - En la misma transacción (`$transaction`), marca el `PlanAtencion` como `completada: true`
   *   y genera un registro inmutable en `AuditLog`.
   */
  async finalizarValoracion(
    centroVidaId: string,
    profesionalId: string,
    valoracionId: string
  ) {
    return prisma.$transaction(async (tx) => {
      // 1. Buscar la valoración filtrando estrictamente por `id` + `centro_vida_id`
      const valoracion = await tx.valoracion.findFirst({
        where: {
          id: valoracionId,
          centro_vida_id: centroVidaId,
        },
        include: {
          periodo_mensual: {
            select: { id: true, anio_mes: true, estado: true },
          },
        },
      });

      if (!valoracion) {
        throw new ValoracionError(
          'Valoración clínica no encontrada en este Centro de Vida.',
          404
        );
      }

      // 2. Bloquear si ya está FINALIZADA (Regla de inmutabilidad clínica -> HTTP 400)
      if (valoracion.estado === EstadoValoracion.FINALIZADA) {
        throw new ValoracionError(
          'Esta valoración clínica ya se encuentra FINALIZADA y no puede ser modificada nuevamente.',
          400
        );
      }

      if (valoracion.periodo_mensual.estado !== EstadoPeriodo.ABIERTO) {
        throw new ValoracionError(
          `El período mensual ${valoracion.periodo_mensual.anio_mes} está CERRADO.`,
          400
        );
      }

      // 3. Verificar que el profesional autenticado tenga asignada el área de esta valoración
      const profesional = await tx.usuario.findFirst({
        where: {
          id: profesionalId,
          centro_vida_id: centroVidaId,
          activo: true,
        },
        select: {
          rol: true,
          areas_asignadas: {
            where: { id: valoracion.area_atencion_id },
            select: { id: true },
          },
        },
      });

      if (
        !profesional ||
        (profesional.areas_asignadas.length === 0 &&
          profesional.rol !== RolUsuario.SUPER_ADMIN)
      ) {
        throw new ValoracionError(
          'Acceso denegado por especialidad: Usted no tiene asignada el Área de Atención de esta valoración para finalizarla.',
          403
        );
      }

      const fechaFinalizacion = new Date();

      // 4. Actualizar estado a FINALIZADA
      const valoracionFinalizada = await tx.valoracion.update({
        where: {
          id: valoracion.id,
        },
        data: {
          estado: EstadoValoracion.FINALIZADA,
          fecha_finalizacion: fechaFinalizacion,
        },
      });

      // 5. Sincronizar el Plan de Atención marcándolo como completado (`completada: true`)
      await tx.planAtencion.updateMany({
        where: {
          centro_vida_id: centroVidaId,
          adulto_mayor_id: valoracion.adulto_mayor_id,
          area_atencion_id: valoracion.area_atencion_id,
          periodo_mensual_id: valoracion.periodo_mensual_id,
        },
        data: {
          completada: true,
        },
      });

      // 6. Registrar evento inmutable en AuditLog
      await tx.auditLog.create({
        data: {
          centro_vida_id: centroVidaId,
          usuario_id: profesionalId,
          accion: 'FINALIZAR_VALORACION',
          entidad_afectada: 'Valoracion',
          entidad_id: valoracion.id,
          datos_anteriores: { estado: EstadoValoracion.BORRADOR },
          datos_nuevos: {
            estado: EstadoValoracion.FINALIZADA,
            fecha_finalizacion: fechaFinalizacion.toISOString(),
            adulto_mayor_id: valoracion.adulto_mayor_id,
            area_atencion_id: valoracion.area_atencion_id,
            periodo_mensual_id: valoracion.periodo_mensual_id,
          },
        },
      });

      return valoracionFinalizada;
    });
  }
}

export const valoracionService = new ValoracionService();
