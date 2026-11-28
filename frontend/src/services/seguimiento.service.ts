import { api } from './api';
import {
  PeriodoMensual,
  AbrirPeriodoDTO,
  AsignarPlanAtencionDTO,
  ResultadoAsignacionPlan,
  ResumenProgresoMes,
  DashboardResumenMes,
} from '../types/seguimiento.types';

// ============================================================================
// SERVICIO DE SEGUIMIENTO MENSUAL Y PLANES DE ATENCIÓN (AXIOS)
// ============================================================================

export interface ApiResponse<T> {
  ok: boolean;
  message?: string;
  total?: number;
  data: T;
}

/**
 * Lista los períodos mensuales del Centro de Vida ordenados del más reciente al más antiguo.
 */
export const getPeriodos = async (): Promise<PeriodoMensual[]> => {
  const response = await api.get<ApiResponse<PeriodoMensual[]>>('/seguimiento/periodos');
  return response.data.data;
};

/**
 * Abre un nuevo período mensual ("YYYY-MM") en estado ABIERTO (Solo ADMIN_CENTRO / SUPER_ADMIN).
 */
export const abrirPeriodo = async (data: AbrirPeriodoDTO): Promise<PeriodoMensual> => {
  const response = await api.post<ApiResponse<PeriodoMensual>>('/seguimiento/periodos', data);
  return response.data.data;
};

/**
 * Cierra definitivamente un período mensual registrando fecha de cierre y AuditLog.
 */
export const cerrarPeriodo = async (periodoId: string): Promise<PeriodoMensual> => {
  const response = await api.patch<ApiResponse<PeriodoMensual>>(
    `/seguimiento/periodos/${periodoId}/cerrar`
  );
  return response.data.data;
};

/**
 * Asigna las áreas de atención obligatorias a un adulto mayor dentro de un período abierto.
 */
export const asignarPlanAtencion = async (
  data: AsignarPlanAtencionDTO
): Promise<ResultadoAsignacionPlan> => {
  const response = await api.post<ApiResponse<ResultadoAsignacionPlan>>(
    '/seguimiento/planes',
    data
  );
  return response.data.data;
};

/**
 * Consulta el progreso y cumplimiento mensual de un adulto mayor en un período específico.
 */
export const getProgresoAdultoMes = async (
  adultoMayorId: string,
  periodoMensualId: string
): Promise<ResumenProgresoMes> => {
  const response = await api.get<ApiResponse<ResumenProgresoMes>>(
    `/seguimiento/progreso/${adultoMayorId}/${periodoMensualId}`
  );
  return response.data.data;
};

/**
 * Obtiene el resumen global y avance por áreas de atención para un período mensual.
 */
export const getResumenPeriodoMes = async (
  periodoMensualId: string
): Promise<DashboardResumenMes> => {
  const response = await api.get<ApiResponse<DashboardResumenMes>>(
    `/seguimiento/dashboard/resumen-mes/${periodoMensualId}`
  );
  return response.data.data;
};
