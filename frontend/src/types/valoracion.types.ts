// ============================================================================
// TIPOS TYPESCRIPT - MÓDULO DE VALORACIONES CLÍNICAS (JSONB)
// ============================================================================

export type EstadoValoracion = 'BORRADOR' | 'FINALIZADA';

export interface ValoracionClinica {
  id: string;
  centro_vida_id: string;
  adulto_mayor_id: string;
  profesional_id: string;
  area_atencion_id: string;
  periodo_mensual_id: string;
  plan_atencion_id: string | null;
  datos_clinicos: Record<string, unknown>;
  diagnostico: string | null;
  recomendaciones: string | null;
  estado: EstadoValoracion;
  fecha_atencion: string;
  fecha_finalizacion: string | null;
  created_at: string;
  updated_at: string;
  area_atencion?: {
    id: string;
    nombre: string;
    codigo?: string | null;
  };
  profesional?: {
    id: string;
    nombre_completo: string;
    tarjeta_profesional?: string | null;
    rol?: string;
  };
  adulto_mayor?: {
    id: string;
    tipo_documento?: string;
    numero_documento: string;
    nombres: string;
    apellidos: string;
  };
  periodo_mensual?: {
    id: string;
    anio_mes: string;
    estado?: string;
  };
}

export interface GuardarBorradorValoracionDTO {
  adulto_mayor_id: string;
  area_atencion_id: string;
  periodo_mensual_id: string;
  datos_clinicos: Record<string, unknown>;
  diagnostico?: string;
  recomendaciones?: string;
}
