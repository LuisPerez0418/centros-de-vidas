import { api } from './api';
import {
  AreaAtencion,
  CrearAreaDTO,
  ActualizarAreaDTO,
} from '../types/administracion.types';

export interface ApiResponse<T> {
  ok: boolean;
  message?: string;
  total?: number;
  data: T;
}

/**
 * Consulta todas las áreas de atención del Centro de Vida.
 */
export const getAreas = async (incluirInactivas = true): Promise<AreaAtencion[]> => {
  const response = await api.get<ApiResponse<AreaAtencion[]>>('/areas-atencion', {
    params: { incluir_inactivas: incluirInactivas },
  });
  return response.data.data;
};

/**
 * Obtiene el detalle de un área de atención por su ID.
 */
export const getAreaById = async (id: string): Promise<AreaAtencion> => {
  const response = await api.get<ApiResponse<AreaAtencion>>(`/areas-atencion/${id}`);
  return response.data.data;
};

/**
 * Registra una nueva área de atención en el catálogo institucional.
 */
export const createArea = async (data: CrearAreaDTO): Promise<AreaAtencion> => {
  const response = await api.post<ApiResponse<AreaAtencion>>('/areas-atencion', data);
  return response.data.data;
};

/**
 * Actualiza los datos o estado de un área de atención.
 */
export const updateArea = async (
  id: string,
  data: ActualizarAreaDTO
): Promise<AreaAtencion> => {
  const response = await api.patch<ApiResponse<AreaAtencion>>(`/areas-atencion/${id}`, data);
  return response.data.data;
};
