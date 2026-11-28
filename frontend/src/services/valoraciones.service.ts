import { api } from './api';
import {
  ValoracionClinica,
  GuardarBorradorValoracionDTO,
} from '../types/valoracion.types';

// ============================================================================
// SERVICIO DE VALORACIONES CLÍNICAS (AXIOS)
// ============================================================================

export interface ApiResponse<T> {
  ok: boolean;
  message?: string;
  total?: number;
  data: T;
}

/**
 * Lista todas las valoraciones clínicas de un adulto mayor en un período mensual.
 */
export const getValoracionesPorAdultoYPeriodo = async (
  adultoMayorId: string,
  periodoMensualId: string
): Promise<ValoracionClinica[]> => {
  const response = await api.get<ApiResponse<ValoracionClinica[]>>(
    `/valoraciones/adulto/${adultoMayorId}/periodo/${periodoMensualId}`
  );
  return response.data.data;
};

/**
 * Obtiene el detalle completo de una valoración clínica por su UUID.
 */
export const getValoracionById = async (id: string): Promise<ValoracionClinica> => {
  const response = await api.get<ApiResponse<ValoracionClinica>>(`/valoraciones/${id}`);
  return response.data.data;
};

/**
 * Guarda o actualiza una valoración en estado BORRADOR (payload JSONB).
 */
export const guardarBorradorValoracion = async (
  data: GuardarBorradorValoracionDTO
): Promise<ValoracionClinica> => {
  const response = await api.post<ApiResponse<ValoracionClinica>>(
    '/valoraciones/borrador',
    data
  );
  return response.data.data;
};

/**
 * Finaliza una valoración clínica volviéndola INMUTABLE, completando el plan y registrando AuditLog.
 */
export const finalizarValoracion = async (id: string): Promise<ValoracionClinica> => {
  const response = await api.patch<ApiResponse<ValoracionClinica>>(
    `/valoraciones/${id}/finalizar`
  );
  return response.data.data;
};
