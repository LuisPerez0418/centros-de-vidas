import { api } from './api';
import { CentroVidaInfo } from '../types/dashboard.types';

// ============================================================================
// SERVICIO DE GESTIÓN DE CENTROS DE VIDA / TENANTS (AXIOS)
// ============================================================================

export interface CentroVidaDetallado extends CentroVidaInfo {
  _count?: {
    adultos_mayores: number;
    usuarios: number;
    areas_atencion: number;
    periodos_mensuales: number;
  };
}

export interface ActualizarMiCentroDTO {
  nombre?: string;
  municipio?: string;
  departamento?: string;
  direccion?: string;
  telefono?: string;
  email_contacto?: string;
}

export interface OnboardingCentroVidaDTO {
  nombre: string;
  nit: string;
  municipio?: string;
  departamento?: string;
  direccion?: string;
  telefono?: string;
  email_contacto?: string;
  admin_nombre_completo: string;
  admin_email: string;
  admin_documento: string;
  admin_password_temporal?: string;
}

export interface ResultadoOnboarding {
  centro_vida: CentroVidaInfo;
  admin_inicial: {
    id: string;
    nombre_completo: string;
    email: string;
    documento: string;
    rol: string;
  };
  areas_creadas: number;
}

interface ApiResponse<T> {
  ok: boolean;
  message?: string;
  data: T;
}

/**
 * Consulta la información completa e indicadores de conteo del Centro de Vida activo.
 */
export const getMiCentroDetallado = async (): Promise<CentroVidaDetallado> => {
  const response = await api.get<ApiResponse<CentroVidaDetallado>>('/centros-vida/mi-centro');
  return response.data.data;
};

/**
 * Actualiza los datos institucionales del Centro de Vida activo (ADMIN_CENTRO / SUPER_ADMIN).
 */
export const actualizarMiCentro = async (
  data: ActualizarMiCentroDTO
): Promise<CentroVidaInfo> => {
  const response = await api.patch<ApiResponse<CentroVidaInfo>>('/centros-vida/mi-centro', data);
  return response.data.data;
};

/**
 * Registra un nuevo Centro de Vida (Tenant) con sus 4 áreas base y su administrador inicial (Solo SUPER_ADMIN).
 */
export const onboardingNuevoCentro = async (
  data: OnboardingCentroVidaDTO
): Promise<ResultadoOnboarding> => {
  const response = await api.post<ApiResponse<ResultadoOnboarding>>(
    '/centros-vida/onboarding',
    data
  );
  return response.data.data;
};
