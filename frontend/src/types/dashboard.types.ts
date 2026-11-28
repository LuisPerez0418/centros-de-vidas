// ============================================================================
// TIPOS TYPESCRIPT - DASHBOARD OPERATIVO Y RESUMEN INSTITUCIONAL
// ============================================================================

import {
  EstadoPeriodo,
  DashboardResumenMes,
  ResumenAreaPendientesDashboard,
} from './seguimiento.types';

export type { EstadoPeriodo, DashboardResumenMes, ResumenAreaPendientesDashboard };

export interface CentroVidaInfo {
  id: string;
  nombre: string;
  nit: string;
  municipio?: string | null;
  departamento?: string | null;
  direccion?: string | null;
  telefono?: string | null;
  email_contacto?: string | null;
  estado_suscripcion?: string;
  activo: boolean;
}
