import { EstadoPeriodo } from '@prisma/client';
import prisma from '../../config/prisma';

// ============================================================================
// SERVICIO DE PERÍODOS MENSUALES Y PLANES DE ATENCIÓN (MULTI-TENANT)
// ============================================================================

export interface AbrirPeriodoDTO {
  anio_mes: string; // Formato "YYYY-MM", ej: "2026-11"
  nombre?: string;  // Ej: "Noviembre 2026"
}

export interface AsignarPlanAtencionDTO {
  adulto_mayor_id: string;
  periodo_mensual_id: string;
  areas_ids: string[]; // IDs de las Áreas de Atención obligatorias para este adulto mayor en el mes
  observacion?: string;
}

export class SeguimientoError extends Error {
  public statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = 'SeguimientoError';
    this.statusCode = statusCode;
  }
}

const REGEX_ANIO_MES = /^\d{4}-(0[1-9]|1[0-2])$/;

export class PeriodoService {
  /**
   * Abre un nuevo Período Mensual (ej. "2026-11") para el Centro de Vida.
   * Garantiza que no exista otro período con el mismo `anio_mes` en ese mismo `centro_vida_id`.
   */
  async abrirPeriodoMensual(centroVidaId: string, usuarioId: string, data: AbrirPeriodoDTO) {
    const anioMes = data.anio_mes.trim();

    if (!REGEX_ANIO_MES.test(anioMes)) {
      throw new SeguimientoError(
        'Formato de período inválido. Debe utilizar el formato "YYYY-MM" (ejemplo: "2026-11").',
        400
      );
    }

    // 1. Verificar duplicidad dentro del mismo Centro de Vida
    const existente = await prisma.periodoMensual.findFirst({
      where: {
        centro_vida_id: centroVidaId,
        anio_mes: anioMes,
      },
    });

    if (existente) {
      throw new SeguimientoError(
        `El período mensual ${anioMes} ya se encuentra registrado en este Centro de Vida (Estado: ${existente.estado}).`,
        409
      );
    }

    // 2. Crear período mensual y registrar auditoría en una transacción atómica
    return prisma.$transaction(async (tx) => {
      const nuevoPeriodo = await tx.periodoMensual.create({
        data: {
          centro_vida_id: centroVidaId,
          anio_mes: anioMes,
          nombre: data.nombre?.trim() || `Período ${anioMes}`,
          estado: EstadoPeriodo.ABIERTO,
        },
      });

      await tx.auditLog.create({
        data: {
          centro_vida_id: centroVidaId,
          usuario_id: usuarioId,
          accion: 'ABRIR_PERIODO_MENSUAL',
          entidad_afectada: 'PeriodoMensual',
          entidad_id: nuevoPeriodo.id,
          datos_nuevos: {
            anio_mes: nuevoPeriodo.anio_mes,
            estado: nuevoPeriodo.estado,
          },
        },
      });

      return nuevoPeriodo;
    });
  }

  /**
   * Cierra un Período Mensual (`EstadoPeriodo.CERRADO`), registra `fecha_cierre`
   * y guarda un evento inmutable en `AuditLog` mediante `$transaction`.
   * Una vez cerrado, ninguna valoración ni plan de atención puede crearse o modificarse en ese mes.
   */
  async cerrarPeriodoMensual(
    centroVidaId: string,
    periodoId: string,
    usuarioId: string
  ) {
    return prisma.$transaction(async (tx) => {
      // 1. Buscar el período filtrando estrictamente por `id` + `centro_vida_id`
      const periodo = await tx.periodoMensual.findFirst({
        where: {
          id: periodoId,
          centro_vida_id: centroVidaId,
        },
      });

      if (!periodo) {
        throw new SeguimientoError(
          'Período mensual no encontrado en este Centro de Vida.',
          404
        );
      }

      if (periodo.estado === EstadoPeriodo.CERRADO) {
        throw new SeguimientoError(
          `El período mensual ${periodo.anio_mes} ya se encuentra CERRADO.`,
          400
        );
      }

      const fechaCierre = new Date();

      // 2. Actualizar el estado del período a CERRADO
      const periodoCerrado = await tx.periodoMensual.update({
        where: {
          id: periodo.id,
        },
        data: {
          estado: EstadoPeriodo.CERRADO,
          fecha_cierre: fechaCierre,
        },
      });

      // 3. Registrar evento inmutable en AuditLog
      await tx.auditLog.create({
        data: {
          centro_vida_id: centroVidaId,
          usuario_id: usuarioId,
          accion: 'CERRAR_PERIODO_MENSUAL',
          entidad_afectada: 'PeriodoMensual',
          entidad_id: periodo.id,
          datos_anteriores: {
            anio_mes: periodo.anio_mes,
            estado: EstadoPeriodo.ABIERTO,
          },
          datos_nuevos: {
            anio_mes: periodoCerrado.anio_mes,
            estado: EstadoPeriodo.CERRADO,
            fecha_cierre: fechaCierre.toISOString(),
          },
        },
      });

      return periodoCerrado;
    });
  }

  /**
   * Lista los períodos mensuales del Centro de Vida.
   */
  async listarPeriodos(centroVidaId: string) {
    return prisma.periodoMensual.findMany({
      where: {
        centro_vida_id: centroVidaId,
      },
      orderBy: { anio_mes: 'desc' },
    });
  }

  /**
   * Asigna el Plan de Atención mensual a un Adulto Mayor específico.
   * - Verifica dentro de una transacción (`$transaction`) que el Adulto Mayor, el Período
   *   y todas las Áreas pertenezcan estrictamente al mismo `centro_vida_id`.
   * - Crea los registros de `PlanAtencion` en estado PENDIENTE (`completada: false`, `es_obligatoria: true`).
   */
  async asignarPlanAtencion(centroVidaId: string, data: AsignarPlanAtencionDTO) {
    const areasIdsUnicos = Array.from(new Set(data.areas_ids));

    if (areasIdsUnicos.length === 0) {
      throw new SeguimientoError(
        'Debe especificar al menos un área de atención obligatoria para el plan mensual.',
        400
      );
    }

    return prisma.$transaction(async (tx) => {
      // 1. Validar que el Adulto Mayor pertenezca al mismo `centro_vida_id` y esté ACTIVO
      const adulto = await tx.adultoMayor.findFirst({
        where: {
          id: data.adulto_mayor_id,
          centro_vida_id: centroVidaId,
        },
        select: { id: true, estado: true, nombres: true, apellidos: true },
      });

      if (!adulto) {
        throw new SeguimientoError(
          'El adulto mayor especificado no existe en este Centro de Vida.',
          404
        );
      }

      if (adulto.estado !== 'ACTIVO') {
        throw new SeguimientoError(
          `No se puede asignar plan de atención a un adulto mayor en estado ${adulto.estado}.`,
          400
        );
      }

      // 2. Validar que el Período Mensual pertenezca al mismo `centro_vida_id` y esté ABIERTO
      const periodo = await tx.periodoMensual.findFirst({
        where: {
          id: data.periodo_mensual_id,
          centro_vida_id: centroVidaId,
        },
        select: { id: true, anio_mes: true, estado: true },
      });

      if (!periodo) {
        throw new SeguimientoError(
          'El período mensual especificado no existe en este Centro de Vida.',
          404
        );
      }

      if (periodo.estado !== EstadoPeriodo.ABIERTO) {
        throw new SeguimientoError(
          `El período mensual ${periodo.anio_mes} está CERRADO y no admite nuevas asignaciones.`,
          400
        );
      }

      // 3. Validar que TODAS las Áreas de Atención pertenezcan al mismo `centro_vida_id` y estén activas
      const areasValidas = await tx.areaAtencion.findMany({
        where: {
          id: { in: areasIdsUnicos },
          centro_vida_id: centroVidaId,
          activa: true,
        },
        select: { id: true, nombre: true },
      });

      if (areasValidas.length !== areasIdsUnicos.length) {
        throw new SeguimientoError(
          'Una o más áreas de atención no existen, están inactivas o no pertenecen a este Centro de Vida.',
          400
        );
      }

      // 4. Crear o asegurar los registros del Plan de Atención en estado PENDIENTE (`completada: false`)
      const planesAsignados = await Promise.all(
        areasIdsUnicos.map((areaId) =>
          tx.planAtencion.upsert({
            where: {
              uq_plan_adulto_area_periodo: {
                centro_vida_id: centroVidaId,
                adulto_mayor_id: data.adulto_mayor_id,
                area_atencion_id: areaId,
                periodo_mensual_id: data.periodo_mensual_id,
              },
            },
            update: {
              es_obligatoria: true,
              ...(data.observacion !== undefined && { observacion: data.observacion.trim() }),
            },
            create: {
              centro_vida_id: centroVidaId,
              adulto_mayor_id: data.adulto_mayor_id,
              area_atencion_id: areaId,
              periodo_mensual_id: data.periodo_mensual_id,
              es_obligatoria: true,
              completada: false, // Estado inicial PENDIENTE
              observacion: data.observacion?.trim(),
            },
            include: {
              area_atencion: {
                select: { id: true, nombre: true, codigo: true },
              },
            },
          })
        )
      );

      return {
        adulto_mayor_id: adulto.id,
        adulto_mayor_nombre: `${adulto.nombres} ${adulto.apellidos}`,
        periodo_mensual_id: periodo.id,
        anio_mes: periodo.anio_mes,
        total_areas_asignadas: planesAsignados.length,
        planes: planesAsignados.map((plan) => ({
          plan_id: plan.id,
          area_atencion_id: plan.area_atencion_id,
          area_nombre: plan.area_atencion.nombre,
          es_obligatoria: plan.es_obligatoria,
          completada: plan.completada,
          estado_seguimiento: plan.completada ? 'FINALIZADA' : 'PENDIENTE',
        })),
      };
    });
  }
}

export const periodoService = new PeriodoService();
