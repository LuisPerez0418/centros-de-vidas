import { api } from './api';
import {
  AdultoMayor,
  CrearAdultoMayorDTO,
  ActualizarAdultoMayorDTO,
} from '../types/adultoMayor.types';

// ============================================================================
// SERVICIO DE ADULTOS MAYORES (CLIENTE API AXIOS)
// ============================================================================

export interface ApiResponse<T> {
  ok: boolean;
  message?: string;
  total?: number;
  data: T;
}

/**
 * Consulta todos los adultos mayores del Centro de Vida autenticado.
 */
export const getAdultosMayores = async (incluirInactivos = false): Promise<AdultoMayor[]> => {
  const response = await api.get<ApiResponse<AdultoMayor[]>>('/adultos-mayores', {
    params: {
      incluir_inactivos: incluirInactivos,
    },
  });
  return response.data.data;
};

/**
 * Consulta el detalle de un adulto mayor por su ID (UUID).
 */
export const getAdultoMayorById = async (id: string): Promise<AdultoMayor> => {
  const response = await api.get<ApiResponse<AdultoMayor>>(`/adultos-mayores/${id}`);
  return response.data.data;
};

/**
 * Registra un nuevo adulto mayor en el centro.
 */
export const createAdultoMayor = async (data: CrearAdultoMayorDTO): Promise<AdultoMayor> => {
  const response = await api.post<ApiResponse<AdultoMayor>>('/adultos-mayores', data);
  return response.data.data;
};

/**
 * Actualiza los datos o estado de un adulto mayor existente.
 */
export const updateAdultoMayor = async (
  id: string,
  data: ActualizarAdultoMayorDTO
): Promise<AdultoMayor> => {
  const response = await api.patch<ApiResponse<AdultoMayor>>(`/adultos-mayores/${id}`, data);
  return response.data.data;
};
