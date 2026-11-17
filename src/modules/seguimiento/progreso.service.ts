import { EstadoAdultoMayor, EstadoValoracion } from '@prisma/client';
import prisma from '../../config/prisma';
import { SeguimientoError } from './periodo.service';

// ============================================================================
// SERVICIO DE PROGRESO, CUMPLIMIENTO MENSUAL Y DASHBOARD (MULTI-TENANT)
// ============================================================================

export type EstadoAreaMes = 'PENDIENTE' | 'BORRADOR' | 'FINALIZADA';

export interface DetalleProgresoArea {
  plan_atencion_id: string;
  area_atencion_id: string;
  area_nombre: string;
  es_obligatoria: boolean;
  estado: EstadoAreaMes;
  valoracion_id: string | null;
  profesional_nombre: string | null;
  fecha_actualizacion: Date | null;
}

export interface ResumenProgresoMes {
  centro_vida_id: string;
  adulto_mayor: {
    id: string;
    documento: string;
    nombre_completo: string;
  };
  periodo: {
    id: string;
    anio_mes: string;
    estado: string;
  };
  metricas: {
    total_areas_asignadas: number;
    areas_pendientes: number;
    areas_en_borrador: number;
    areas_finalizadas: number;
    porcentaje_completitud: number;
  };
  detalle_areas: DetalleProgresoArea[];
}

export interface ResumenAreaPendientesDashboard {
  area_atencion_id: string;
  area_nombre: string;
  total_asignadas: number;
  finalizadas: number;
  en_borrador: number;
  pendientes_por_finalizar: number;
  porcentaje_avance: number;
}

export interface DashboardResumenMes {
  centro_vida_id: string;
  periodo: {
    id: string;
    anio_mes: string;
    nombre: string | null;
    estado: string;
    fecha_apertura: Date;
    fecha_cierre: Date | null;
  };
  adultos_mayores: {
    total_activos_centro: number;
    con_plan_en_periodo: number;
  };
  valoraciones: {
    total_registradas: number;
    en_borrador: number;
    finalizadas: number;
  };
  cumplimiento_planes: {
    total_planes_asignados: number;
    planes_completados: number;
    planes_pendientes: number;
    porcentaje_completitud_global: number;
  };
  areas_con_mas_pendientes: ResumenAreaPendientesDashboard[];
}

export class ProgresoService {
  /**
   * Consulta el estado de avance mensual de un Adulto Mayor en un Período específico.
   * Calcula cuántas áreas tiene asignadas, cuántas están PENDIENTES, en BORRADOR,
   * cuántas FINALIZADAS y el porcentaje de completitud (0% - 100%).
   */
  async consultarEstadoMes(
    centroVidaId: string,
    adultoMayorId: string,
    periodoMensualId: string
  ): Promise<ResumenProgresoMes> {
    // 1. Verificar que el Adulto Mayor pertenezca al `centro_vida_id`
    const adulto = await prisma.adultoMayor.findFirst({
      where: {
        id: adultoMayorId,
        centro_vida_id: centroVidaId,
      },
      select: {
        id: true,
        numero_documento: true,
        nombres: true,
        apellidos: true,
      },
    });

    if (!adulto) {
      throw new SeguimientoError(
        'Adulto mayor no encontrado en este Centro de Vida.',
        404
      );
    }

    // 2. Verificar que el Período Mensual pertenezca al `centro_vida_id`
    const periodo = await prisma.periodoMensual.findFirst({
      where: {
        id: periodoMensualId,
        centro_vida_id: centroVidaId,
      },
      select: {
        id: true,
        anio_mes: true,
        estado: true,
      },
    });

    if (!periodo) {
      throw new SeguimientoError(
        'Período mensual no encontrado en este Centro de Vida.',
        404
      );
    }

    // 3. Obtener todas las áreas asignadas en el PlanAtencion de ese adulto y período
    const planes = await prisma.planAtencion.findMany({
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
          },
        },
      },
      orderBy: {
        area_atencion: {
          nombre: 'asc',
        },
      },
    });

    // 4. Obtener las valoraciones registradas para ese adulto y período en el mismo Centro de Vida
    const valoraciones = await prisma.valoracion.findMany({
      where: {
        centro_vida_id: centroVidaId,
        adulto_mayor_id: adultoMayorId,
        periodo_mensual_id: periodoMensualId,
      },
      select: {
        id: true,
        area_atencion_id: true,
        estado: true,
        updated_at: true,
        profesional: {
          select: {
            nombre_completo: true,
          },
        },
      },
    });

    // Mapa rápido de valoración por `area_atencion_id`
    const mapaValoraciones = new Map(
      valoraciones.map((val) => [val.area_atencion_id, val])
    );

    let areasPendientes = 0;
    let areasEnBorrador = 0;
    let areasFinalizadas = 0;

    const detalleAreas: DetalleProgresoArea[] = planes.map((plan) => {
      const valoracion = mapaValoraciones.get(plan.area_atencion_id);

      let estadoArea: EstadoAreaMes = 'PENDIENTE';
      if (valoracion) {
        if (valoracion.estado === EstadoValoracion.FINALIZADA) {
          estadoArea = 'FINALIZADA';
          areasFinalizadas++;
        } else {
          estadoArea = 'BORRADOR';
          areasEnBorrador++;
        }
      } else {
        areasPendientes++;
      }

      return {
        plan_atencion_id: plan.id,
        area_atencion_id: plan.area_atencion_id,
        area_nombre: plan.area_atencion.nombre,
        es_obligatoria: plan.es_obligatoria,
        estado: estadoArea,
        valoracion_id: valoracion?.id ?? null,
        profesional_nombre: valoracion?.profesional.nombre_completo ?? null,
        fecha_actualizacion: valoracion?.updated_at ?? null,
      };
    });

    const totalAreasAsignadas = planes.length;
    const porcentajeCompletitud =
      totalAreasAsignadas > 0
        ? Number(((areasFinalizadas / totalAreasAsignadas) * 100).toFixed(2))
        : 0;

    return {
      centro_vida_id: centroVidaId,
      adulto_mayor: {
        id: adulto.id,
        documento: adulto.numero_documento,
        nombre_completo: `${adulto.nombres} ${adulto.apellidos}`,
      },
      periodo: {
        id: periodo.id,
        anio_mes: periodo.anio_mes,
        estado: periodo.estado,
      },
      metricas: {
        total_areas_asignadas: totalAreasAsignadas,
        areas_pendientes: areasPendientes,
        areas_en_borrador: areasEnBorrador,
        areas_finalizadas: areasFinalizadas,
        porcentaje_completitud: porcentajeCompletitud,
      },
      detalle_areas: detalleAreas,
    };
  }

  /**
   * Obtiene las métricas agregadas del Dashboard para un Período Mensual del Centro de Vida:
   * - Total de adultos mayores activos y con plan en el mes.
   * - Total de valoraciones separadas por estado (BORRADOR y FINALIZADA).
   * - Ranking de Áreas de Atención con más pendientes en el mes.
   */
  async obtenerResumenDashboardMes(
    centroVidaId: string,
    periodoMensualId: string
  ): Promise<DashboardResumenMes> {
    // 1. Verificar pertenencia Multi-tenant del Período Mensual
    const periodo = await prisma.periodoMensual.findFirst({
      where: {
        id: periodoMensualId,
        centro_vida_id: centroVidaId,
      },
    });

    if (!periodo) {
      throw new SeguimientoError(
        'Período mensual no encontrado en este Centro de Vida.',
        404
      );
    }

    // 2. Ejecutar consultas en paralelo filtrando siempre por `centro_vida_id`
    const [totalAdultosActivos, planesMes, valoracionesMes] = await Promise.all([
      prisma.adultoMayor.count({
        where: {
          centro_vida_id: centroVidaId,
          estado: EstadoAdultoMayor.ACTIVO,
        },
      }),
      prisma.planAtencion.findMany({
        where: {
          centro_vida_id: centroVidaId,
          periodo_mensual_id: periodoMensualId,
        },
        include: {
          area_atencion: {
            select: {
              id: true,
              nombre: true,
            },
          },
        },
      }),
      prisma.valoracion.findMany({
        where: {
          centro_vida_id: centroVidaId,
          periodo_mensual_id: periodoMensualId,
        },
        select: {
          id: true,
          adulto_mayor_id: true,
          area_atencion_id: true,
          estado: true,
        },
      }),
    ]);

    // 3. Calcular Adultos Mayores únicos con plan asignado en este período
    const adultosConPlanSet = new Set(planesMes.map((p) => p.adulto_mayor_id));

    // 4. Contabilizar valoraciones por estado (BORRADOR vs FINALIZADA)
    let valoracionesEnBorrador = 0;
    let valoracionesFinalizadas = 0;

    // Mapa clave `${adulto_mayor_id}_${area_atencion_id}` -> estado de valoración
    const mapaEstadoValoracion = new Map<string, EstadoValoracion>();

    for (const val of valoracionesMes) {
      mapaEstadoValoracion.set(
        `${val.adulto_mayor_id}_${val.area_atencion_id}`,
        val.estado
      );
      if (val.estado === EstadoValoracion.FINALIZADA) {
        valoracionesFinalizadas++;
      } else {
        valoracionesEnBorrador++;
      }
    }

    // 5. Agrupar planes por Área de Atención para identificar las áreas con más pendientes
    const acumuladoPorArea = new Map<
      string,
      {
        area_atencion_id: string;
        area_nombre: string;
        total_asignadas: number;
        finalizadas: number;
        en_borrador: number;
      }
    >();

    let planesCompletados = 0;

    for (const plan of planesMes) {
      const claveVal = `${plan.adulto_mayor_id}_${plan.area_atencion_id}`;
      const estadoVal = mapaEstadoValoracion.get(claveVal);
      const estaFinalizada =
        plan.completada || estadoVal === EstadoValoracion.FINALIZADA;

      if (estaFinalizada) {
        planesCompletados++;
      }

      const registroArea = acumuladoPorArea.get(plan.area_atencion_id) ?? {
        area_atencion_id: plan.area_atencion_id,
        area_nombre: plan.area_atencion.nombre,
        total_asignadas: 0,
        finalizadas: 0,
        en_borrador: 0,
      };

      registroArea.total_asignadas++;
      if (estaFinalizada) {
        registroArea.finalizadas++;
      } else if (estadoVal === EstadoValoracion.BORRADOR) {
        registroArea.en_borrador++;
      }

      acumuladoPorArea.set(plan.area_atencion_id, registroArea);
    }

    // 6. Construir y ordenar ranking de áreas con más pendientes (de mayor a menor pendiente)
    const areasConMasPendientes: ResumenAreaPendientesDashboard[] = Array.from(
      acumuladoPorArea.values()
    )
      .map((item) => {
        const pendientesPorFinalizar = item.total_asignadas - item.finalizadas;
        const porcentajeAvance =
          item.total_asignadas > 0
            ? Number(((item.finalizadas / item.total_asignadas) * 100).toFixed(2))
            : 0;

        return {
          area_atencion_id: item.area_atencion_id,
          area_nombre: item.area_nombre,
          total_asignadas: item.total_asignadas,
          finalizadas: item.finalizadas,
          en_borrador: item.en_borrador,
          pendientes_por_finalizar: pendientesPorFinalizar,
          porcentaje_avance: porcentajeAvance,
        };
      })
      .sort(
        (a, b) =>
          b.pendientes_por_finalizar - a.pendientes_por_finalizar ||
          a.area_nombre.localeCompare(b.area_nombre)
      );

    const totalPlanesAsignados = planesMes.length;
    const planesPendientes = totalPlanesAsignados - planesCompletados;
    const porcentajeCompletitudGlobal =
      totalPlanesAsignados > 0
        ? Number(((planesCompletados / totalPlanesAsignados) * 100).toFixed(2))
        : 0;

    return {
      centro_vida_id: centroVidaId,
      periodo: {
        id: periodo.id,
        anio_mes: periodo.anio_mes,
        nombre: periodo.nombre,
        estado: periodo.estado,
        fecha_apertura: periodo.fecha_apertura,
        fecha_cierre: periodo.fecha_cierre,
      },
      adultos_mayores: {
        total_activos_centro: totalAdultosActivos,
        con_plan_en_periodo: adultosConPlanSet.size,
      },
      valoraciones: {
        total_registradas: valoracionesMes.length,
        en_borrador: valoracionesEnBorrador,
        finalizadas: valoracionesFinalizadas,
      },
      cumplimiento_planes: {
        total_planes_asignados: totalPlanesAsignadasSeguro(totalPlanesAsignados),
        planes_completados: planesCompletados,
        planes_pendientes: planesPendientes,
        porcentaje_completitud_global: porcentajeCompletitudGlobal,
      },
      areas_con_mas_pendientes: areasConMasPendientes,
    };
  }
}

function totalPlanesAsignadasSeguro(valor: number): number {
  return valor;
}

export const progresoService = new ProgresoService();
