import { api } from './api';
import { AuditLogItem, FiltrosAuditLog } from '../types/auditoria.types';

// ============================================================================
// SERVICIO DE AUDITORÍA INMUTABLE (AXIOS)
// ============================================================================

export interface ApiResponse<T> {
  ok: boolean;
  message?: string;
  total?: number;
  data: T;
}

/**
 * Consulta los eventos inmutables de auditoría del Centro de Vida activo.
 * Endpoint: GET /api/v1/audit-logs
 */
export const getAuditLogs = async (filtros?: FiltrosAuditLog): Promise<AuditLogItem[]> => {
  const response = await api.get<ApiResponse<AuditLogItem[]>>('/audit-logs', {
    params: {
      ...(filtros?.entidad_afectada ? { entidad_afectada: filtros.entidad_afectada } : {}),
      ...(filtros?.accion ? { accion: filtros.accion } : {}),
      ...(filtros?.limit ? { limit: filtros.limit } : {}),
    },
  });
  return response.data.data;
};
