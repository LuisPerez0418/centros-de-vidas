// ============================================================================
// UTILIDADES DE VALIDACIÓN DE FORMATO (UUID, FECHAS, ETC.)
// ============================================================================

/**
 * Expresión regular estándar para validar identificadores UUID (versiones 1 a 5).
 */
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Verifica si una cadena de texto tiene el formato de un UUID válido.
 * Previene errores de conversión en PostgreSQL (`@db.Uuid`) antes de consultar Prisma.
 */
export function esUuidValido(id: string): boolean {
  if (!id || typeof id !== 'string') {
    return false;
  }
  return UUID_REGEX.test(id.trim());
}
