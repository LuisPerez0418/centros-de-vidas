// ============================================================================
// TIPOS TYPESCRIPT - ADMINISTRACIÓN (ÁREAS DE ATENCIÓN Y USUARIOS / PROFESIONALES)
// ============================================================================

import { RolUsuario } from './auth.types';

export type { RolUsuario };

export interface AreaAtencion {
  id: string;
  centro_vida_id?: string;
  nombre: string;
  codigo?: string | null;
  descripcion?: string | null;
  obligatoria_por_defecto: boolean;
  activa: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface CrearAreaDTO {
  nombre: string;
  codigo?: string;
  descripcion?: string;
  obligatoria_por_defecto?: boolean;
}

export interface ActualizarAreaDTO extends Partial<CrearAreaDTO> {
  activa?: boolean;
}

export interface UsuarioProfesional {
  id: string;
  centro_vida_id: string;
  nombre_completo: string;
  email: string;
  documento: string;
  tarjeta_profesional?: string | null;
  rol: RolUsuario;
  activo: boolean;
  ultimo_acceso?: string | null;
  created_at?: string;
  updated_at?: string;
  areas_asignadas: AreaAtencion[];
}

export interface CrearUsuarioDTO {
  nombre_completo: string;
  email: string;
  documento: string;
  password_temporal?: string;
  tarjeta_profesional?: string;
  rol?: RolUsuario;
  areas_ids?: string[];
}

export interface ActualizarUsuarioDTO {
  nombre_completo?: string;
  email?: string;
  documento?: string;
  tarjeta_profesional?: string;
  rol?: RolUsuario;
  areas_ids?: string[];
}
