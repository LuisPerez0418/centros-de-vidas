// ============================================================================
// FUENTE ÚNICA DE VERDAD - TIPOS DE AUTENTICACIÓN Y ROLES (RBAC)
// ============================================================================

export type RolUsuario =
  | 'SUPER_ADMIN'
  | 'ADMIN_CENTRO'
  | 'COORDINADOR'
  | 'PROFESIONAL'
  | 'AUXILIAR'
  | 'AUDITOR';

export interface AreaAsignada {
  id: string;
  nombre: string;
  codigo: string;
}

export interface UserSession {
  id: string;
  nombre: string;
  email: string;
  documento?: string;
  rol: RolUsuario;
  centroVidaId: string;
  centroVidaNombre?: string;
  centroVidaNit?: string;
  areasAsignadas?: AreaAsignada[];
}

export interface CambiarPasswordDTO {
  password_actual: string;
  password_nueva: string;
}
