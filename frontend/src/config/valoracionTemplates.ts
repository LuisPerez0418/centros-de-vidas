// ============================================================================
// PLANTILLAS DINÁMICAS DE FORMULARIOS CLÍNICOS JSONB POR ESPECIALIDAD
// ============================================================================

export type TipoCampoClinico = 'text' | 'number' | 'select' | 'textarea';

export interface CampoClinicoConfig {
  key: string;
  label: string;
  type: TipoCampoClinico;
  placeholder?: string;
  options?: string[];
  colSpan?: 1 | 2;
  unit?: string;
}

export interface PlantillaValoracion {
  id: string;
  titulo: string;
  subtitulo: string;
  campos: CampoClinicoConfig[];
}

const PLANTILLA_MEDICINA: PlantillaValoracion = {
  id: 'MEDICINA',
  titulo: 'Valoración Médica y Control Geriátrico',
  subtitulo: 'Signos vitales, independencia funcional (Barthel) y control farmacológico',
  campos: [
    {
      key: 'presion_arterial',
      label: 'Tensión Arterial (mmHg)',
      type: 'text',
      placeholder: 'Ej. 120/80',
    },
    {
      key: 'frecuencia_cardiaca',
      label: 'Frecuencia Cardíaca (lpm)',
      type: 'number',
      placeholder: 'Ej. 72',
    },
    {
      key: 'temperatura',
      label: 'Temperatura (°C)',
      type: 'number',
      placeholder: 'Ej. 36.5',
    },
    {
      key: 'saturacion_o2',
      label: 'Saturación O₂ (%)',
      type: 'number',
      placeholder: 'Ej. 96',
    },
    {
      key: 'indice_barthel',
      label: 'Índice de Barthel (0 - 100)',
      type: 'number',
      placeholder: 'Ej. 90 (Independencia funcional)',
    },
    {
      key: 'riesgo_caidas',
      label: 'Riesgo de Caídas',
      type: 'select',
      options: ['Bajo', 'Moderado', 'Alto'],
    },
    {
      key: 'antecedentes_relevantes',
      label: 'Antecedentes Patológicos y Hallazgos Físicos',
      type: 'textarea',
      placeholder: 'Hipertensión, diabetes, artrosis, hallazgos al examen físico...',
      colSpan: 2,
    },
    {
      key: 'medicacion_actual',
      label: 'Medicación Actual y Adherencia',
      type: 'textarea',
      placeholder: 'Medicamentos formulados, dosis y adherencia reportada...',
      colSpan: 2,
    },
  ],
};

const PLANTILLA_PSICOLOGIA: PlantillaValoracion = {
  id: 'PSICOLOGIA',
  titulo: 'Valoración Psicológica y Cognitiva',
  subtitulo: 'Tamizaje cognitivo (Mini-Mental), estado afectivo (Yesavage) y conducta',
  campos: [
    {
      key: 'puntaje_minimental',
      label: 'Puntaje Mini-Mental (0 - 30)',
      type: 'number',
      placeholder: 'Ej. 26',
    },
    {
      key: 'escala_yesavage',
      label: 'Escala de Yesavage - Depresión (0 - 15)',
      type: 'number',
      placeholder: 'Ej. 3',
    },
    {
      key: 'estado_emocional',
      label: 'Estado Emocional Predominante',
      type: 'select',
      options: [
        'Estable / Eutímico',
        'Ansiedad leve',
        'Ánimo deprimido',
        'Labilidad emocional',
        'Aislamiento / Apatía',
      ],
    },
    {
      key: 'orientacion_tiempo_espacio',
      label: 'Orientación en Tiempo y Espacio',
      type: 'select',
      options: ['Orientado', 'Parcialmente desorientado', 'Desorientado'],
    },
    {
      key: 'observaciones_conductuales',
      label: 'Observaciones Conductuales y Cognitivas',
      type: 'textarea',
      placeholder: 'Memoria reciente, lenguaje, interacción grupal, calidad del sueño...',
      colSpan: 2,
    },
  ],
};

const PLANTILLA_NUTRICION: PlantillaValoracion = {
  id: 'NUTRICION',
  titulo: 'Valoración Nutricional y Antropometría',
  subtitulo: 'Control de peso, talla, IMC, tamizaje MNA y plan alimentario',
  campos: [
    {
      key: 'peso_kg',
      label: 'Peso Actual (kg)',
      type: 'number',
      placeholder: 'Ej. 64.5',
    },
    {
      key: 'talla_cm',
      label: 'Talla (cm)',
      type: 'number',
      placeholder: 'Ej. 162',
    },
    {
      key: 'imc',
      label: 'IMC (kg/m²)',
      type: 'number',
      placeholder: 'Ej. 24.6',
    },
    {
      key: 'puntaje_mna',
      label: 'Tamizaje Nutricional MNA (0 - 30)',
      type: 'number',
      placeholder: 'Ej. 24',
    },
    {
      key: 'estado_nutricional',
      label: 'Clasificación Nutricional',
      type: 'select',
      options: [
        'Estado nutricional normal',
        'Riesgo de desnutrición',
        'Desnutrición',
        'Sobrepeso',
        'Obesidad',
      ],
      colSpan: 2,
    },
    {
      key: 'requerimiento_dietario',
      label: 'Plan Alimentario y Restricciones Dietarias',
      type: 'textarea',
      placeholder: 'Dieta hiposódica, hipoglucémica, blanda, suplementación oral...',
      colSpan: 2,
    },
  ],
};

const PLANTILLA_TRABAJO_SOCIAL: PlantillaValoracion = {
  id: 'TRABAJO_SOCIAL',
  titulo: 'Valoración Sociofamiliar y Redes de Apoyo',
  subtitulo: 'Entorno habitacional, vulnerabilidad social y vínculos familiares',
  campos: [
    {
      key: 'red_de_apoyo',
      label: 'Fortaleza de Red de Apoyo',
      type: 'select',
      options: [
        'Sólida (Familia presente y activa)',
        'Parcial (Apoyo ocasional)',
        'Débil (Vive solo / red limitada)',
        'En riesgo de abandono',
      ],
    },
    {
      key: 'tipo_vivienda',
      label: 'Condición de Vivienda',
      type: 'select',
      options: ['Propia', 'Familiar', 'Arrendada', 'Hogar de paso / Albergue'],
    },
    {
      key: 'situacion_economica',
      label: 'Fuente Principal de Ingresos',
      type: 'select',
      options: [
        'Pensión',
        'Subsidio Colombia Mayor',
        'Apoyo familiar',
        'Ingresos informales',
        'Sin ingresos fijos',
      ],
    },
    {
      key: 'nivel_vulnerabilidad',
      label: 'Nivel de Vulnerabilidad Social',
      type: 'select',
      options: ['Bajo', 'Medio', 'Alto', 'Crítico'],
    },
    {
      key: 'observaciones_sociofamiliares',
      label: 'Concepto Sociofamiliar y Gestiones Requeridas',
      type: 'textarea',
      placeholder: 'Dinámica familiar, acceso a programas municipales, seguimiento domiciliario...',
      colSpan: 2,
    },
  ],
};

const PLANTILLA_GENERICA: PlantillaValoracion = {
  id: 'GENERICA',
  titulo: 'Valoración Especializada del Área',
  subtitulo: 'Registro clínico estructurado en formato JSONB',
  campos: [
    {
      key: 'motivo_atencion',
      label: 'Motivo de Atención / Objetivo del Mes',
      type: 'text',
      placeholder: 'Seguimiento mensual del adulto mayor...',
      colSpan: 2,
    },
    {
      key: 'escala_funcional',
      label: 'Escala o Indicador de Evaluación',
      type: 'text',
      placeholder: 'Ej. Escala de Tinetti / Movilidad / Capacidad funcional',
      colSpan: 2,
    },
    {
      key: 'hallazgos_evaluacion',
      label: 'Hallazgos de la Valoración',
      type: 'textarea',
      placeholder: 'Descripción detallada de hallazgos clínicos o funcionales...',
      colSpan: 2,
    },
    {
      key: 'plan_intervencion',
      label: 'Plan de Intervención del Área',
      type: 'textarea',
      placeholder: 'Terapias, ejercicios o intervenciones programadas...',
      colSpan: 2,
    },
  ],
};

/**
 * Selecciona la plantilla de formulario clínico adecuada según código o nombre del área.
 */
export const obtenerPlantillaPorArea = (
  nombreArea?: string,
  codigoArea?: string | null
): PlantillaValoracion => {
  const codigo = (codigoArea || '').toUpperCase();
  const nombre = (nombreArea || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (codigo.startsWith('MED') || nombre.includes('medicin')) {
    return PLANTILLA_MEDICINA;
  }
  if (codigo.startsWith('PSI') || nombre.includes('psicolog')) {
    return PLANTILLA_PSICOLOGIA;
  }
  if (codigo.startsWith('NUT') || nombre.includes('nutric')) {
    return PLANTILLA_NUTRICION;
  }
  if (codigo.startsWith('TSO') || nombre.includes('trabajo social') || nombre.includes('social')) {
    return PLANTILLA_TRABAJO_SOCIAL;
  }

  return PLANTILLA_GENERICA;
};
