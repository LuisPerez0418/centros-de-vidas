import prisma from '../../config/prisma';

// ============================================================================
// SERVICIO DE AUDITORÍA INMUTABLE (MULTI-TENANT)
// ============================================================================

export interface FiltrosAuditLog {
  entidad_afectada?: string;
  accion?: string;
  limit?: number;
}

export class AuditService {
  /**
   * Lista el historial de auditoría del Centro de Vida ordenado de forma descendente
   * (`created_at: 'desc'`), filtrando obligatoriamente por `centro_vida_id`.
   * Incluye los datos básicos del usuario ejecutor sin exponer credenciales.
   */
  async findAll(centroVidaId: string, filtros?: FiltrosAuditLog) {
    const limite = Math.min(Math.max(Number(filtros?.limit) || 100, 1), 500);

    return prisma.auditLog.findMany({
      where: {
        centro_vida_id: centroVidaId,
        ...(filtros?.entidad_afectada && {
          entidad_afectada: filtros.entidad_afectada.trim(),
        }),
        ...(filtros?.accion && {
          accion: filtros.accion.trim(),
        }),
      },
      include: {
        usuario: {
          select: {
            id: true,
            nombre_completo: true,
            email: true,
            documento: true,
            rol: true,
          },
        },
      },
      orderBy: {
        created_at: 'desc',
      },
      take: limite,
    });
  }
}

export const auditService = new AuditService();
