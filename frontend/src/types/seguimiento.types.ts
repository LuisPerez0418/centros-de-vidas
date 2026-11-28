// ============================================================================
// TIPOS TYPESCRIPT - MÓDULO DE SEGUIMIENTO MENSUAL Y PLANES DE ATENCIÓN
// ============================================================================

export type EstadoPeriodo = 'ABIERTO' | 'CERRADO';

export type EstadoAreaMes = 'PENDIENTE' | 'BORRADOR' | 'FINALIZADA';

export interface PeriodoMensual {
  id: string;
  centro_vida_id: string;
  anio_mes: string;
  nombre: string | null;
  estado: EstadoPeriodo;
  fecha_apertura: string;
  fecha_cierre: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface AbrirPeriodoDTO {
  anio_mes: string; // Formato estricto "YYYY-MM", ej: "2026-11"
  nombre?: string;  // Ej: "Noviembre 2026"
}

export interface AsignarPlanAtencionDTO {
  adulto_mayor_id: string;
  periodo_mensual_id: string;
  areas_ids: string[];
  observacion?: string;
}

export interface PlanAsignadoItem {
  plan_id: string;
  area_atencion_id: string;
  area_nombre: string;
  es_obligatoria: boolean;
  completada: boolean;
  estado_seguimiento: EstadoAreaMes;
}

export interface ResultadoAsignacionPlan {
  adulto_mayor_id: string;
  adulto_mayor_nombre: string;
  periodo_mensual_id: string;
  anio_mes: string;
  total_areas_asignadas: number;
  planes: PlanAsignadoItem[];
}

export interface DetalleProgresoArea {
  plan_atencion_id: string;
  area_atencion_id: string;
  area_nombre: string;
  es_obligatoria: boolean;
  estado: EstadoAreaMes;
  valoracion_id: string | null;
  profesional_nombre: string | null;
  fecha_actualizacion: string | null;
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
    estado: EstadoPeriodo;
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
    estado: EstadoPeriodo;
    fecha_apertura: string;
    fecha_cierre: string | null;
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
