// ============================================================================
// TIPOS TYPESCRIPT - MÓDULO DE ADULTOS MAYORES (SAAS CENTROS DE VIDA)
// ============================================================================

export type TipoDocumento = 'CC' | 'CE' | 'PA' | 'PEP' | 'PPT';

export type EstadoAdultoMayor = 'ACTIVO' | 'INACTIVO' | 'RETIRADO' | 'FALLECIDO';

export interface AdultoMayor {
  id: string;
  centro_vida_id: string;
  tipo_documento: TipoDocumento;
  numero_documento: string;
  nombres: string;
  apellidos: string;
  fecha_nacimiento: string;
  sexo?: string | null;
  eps?: string | null;
  grupo_sanguineo?: string | null;
  direccion?: string | null;
  telefono_contacto?: string | null;
  acudiente_nombre?: string | null;
  acudiente_telefono?: string | null;
  acudiente_parentesco?: string | null;
  estado: EstadoAdultoMayor;
  fecha_ingreso?: string | null;
  observaciones_generales?: string | null;
  consentimiento_datos?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface CrearAdultoMayorDTO {
  tipo_documento?: TipoDocumento;
  numero_documento: string;
  nombres: string;
  apellidos: string;
  fecha_nacimiento: string;
  sexo?: string;
  eps?: string;
  grupo_sanguineo?: string;
  direccion?: string;
  telefono_contacto?: string;
  acudiente_nombre?: string;
  acudiente_telefono?: string;
  acudiente_parentesco?: string;
  fecha_ingreso?: string;
  observaciones_generales?: string;
  consentimiento_datos: boolean;
}

export interface ActualizarAdultoMayorDTO extends Partial<CrearAdultoMayorDTO> {
  estado?: EstadoAdultoMayor;
}
