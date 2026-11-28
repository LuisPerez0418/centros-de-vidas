import { api } from './api';
import { DashboardResumenMes, CentroVidaInfo } from '../types/dashboard.types';

// ============================================================================
// SERVICIO DEL DASHBOARD E IDENTIDAD DEL CENTRO DE VIDA (AXIOS)
// ============================================================================

export interface ApiResponse<T> {
  ok: boolean;
  message?: string;
  data: T;
}

/**
 * Obtiene las métricas globales del mes y el desglose por áreas de atención.
 * Endpoint: GET /api/v1/dashboard/resumen-mes/:periodoId
 */
export const getResumenMes = async (periodoId: string): Promise<DashboardResumenMes> => {
  const response = await api.get<ApiResponse<DashboardResumenMes>>(
    `/dashboard/resumen-mes/${periodoId}`
  );
  return response.data.data;
};

/**
 * Consulta la información institucional del Centro de Vida activo (Tenant).
 * Endpoint: GET /api/v1/centros-vida/mi-centro
 */
export const getMiCentro = async (): Promise<CentroVidaInfo> => {
  const response = await api.get<ApiResponse<CentroVidaInfo>>('/centros-vida/mi-centro');
  return response.data.data;
};
