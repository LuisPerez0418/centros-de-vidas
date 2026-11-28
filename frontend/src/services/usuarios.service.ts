import { api } from './api';
import {
  UsuarioProfesional,
  CrearUsuarioDTO,
  ActualizarUsuarioDTO,
} from '../types/administracion.types';

export interface ApiResponse<T> {
  ok: boolean;
  message?: string;
  total?: number;
  data: T;
}

/**
 * Consulta la lista de usuarios y profesionales del Centro de Vida.
 */
export const getUsuarios = async (soloActivos = false): Promise<UsuarioProfesional[]> => {
  const response = await api.get<ApiResponse<UsuarioProfesional[]>>('/usuarios', {
    params: { solo_activos: soloActivos },
  });
  return response.data.data;
};

/**
 * Obtiene el detalle de un usuario por su ID.
 */
export const getUsuarioById = async (id: string): Promise<UsuarioProfesional> => {
  const response = await api.get<ApiResponse<UsuarioProfesional>>(`/usuarios/${id}`);
  return response.data.data;
};

/**
 * Registra un nuevo profesional o administrador en el Centro de Vida.
 */
export const createUsuario = async (
  data: CrearUsuarioDTO
): Promise<UsuarioProfesional> => {
  const response = await api.post<ApiResponse<UsuarioProfesional>>('/usuarios', data);
  return response.data.data;
};

/**
 * Actualiza los datos o áreas asignadas de un usuario.
 */
export const updateUsuario = async (
  id: string,
  data: ActualizarUsuarioDTO
): Promise<UsuarioProfesional> => {
  const response = await api.patch<ApiResponse<UsuarioProfesional>>(`/usuarios/${id}`, data);
  return response.data.data;
};

/**
 * Alterna el estado de activación de un usuario (Soft Delete / Reactivación).
 */
export const suspenderUsuario = async (
  id: string,
  nuevoEstadoActivo = false
): Promise<UsuarioProfesional> => {
  const response = await api.patch<ApiResponse<UsuarioProfesional>>(
    `/usuarios/${id}/suspender`,
    { activo: nuevoEstadoActivo }
  );
  return response.data.data;
};
