// ============================================================================
// TIPOS TYPESCRIPT - AUDITORÍA INMUTABLE (AUDIT LOGS)
// ============================================================================

import { RolUsuario } from './auth.types';

export interface AuditLogUsuario {
  id: string;
  nombre_completo: string;
  email: string;
  documento: string;
  rol: RolUsuario;
}

export interface AuditLogItem {
  id: string;
  centro_vida_id: string;
  usuario_id: string | null;
  accion: string;
  entidad_afectada: string;
  entidad_id: string;
  datos_anteriores: Record<string, unknown> | null;
  datos_nuevos: Record<string, unknown> | null;
  ip_origen: string | null;
  user_agent: string | null;
  created_at: string;
  usuario: AuditLogUsuario | null;
}

export interface FiltrosAuditLog {
  entidad_afectada?: string;
  accion?: string;
  limit?: number;
}
