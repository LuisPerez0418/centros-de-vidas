import { Request, Response } from 'express';
import { auditService } from './audit.service';

// ============================================================================
// CONTROLADOR DE AUDITORÍA (SOLO ADMINISTRADOR / COORDINADOR)
// ============================================================================

export class AuditController {
  /**
   * GET /api/v1/audit-logs
   * Lista el historial inmutable de eventos críticos del Centro de Vida.
   */
  async findAll(req: Request, res: Response): Promise<void> {
    try {
      const centroVidaId = req.centro_vida_id;
      if (!centroVidaId) {
        res.status(401).json({
          ok: false,
          message: 'Contexto de Centro de Vida no encontrado en la sesión.',
        });
        return;
      }

      const entidadAfectada =
        typeof req.query.entidad_afectada === 'string'
          ? req.query.entidad_afectada
          : undefined;
      const accion =
        typeof req.query.accion === 'string' ? req.query.accion : undefined;
      const limit =
        typeof req.query.limit === 'string' ? Number(req.query.limit) : undefined;

      const logs = await auditService.findAll(centroVidaId, {
        entidad_afectada: entidadAfectada,
        accion,
        limit,
      });

      res.status(200).json({
        ok: true,
        total: logs.length,
        data: logs,
      });
    } catch (error) {
      console.error('[AuditController.findAll Error]:', error);
      res.status(500).json({
        ok: false,
        message: 'Error interno al consultar los registros de auditoría.',
      });
    }
  }
}

export const auditController = new AuditController();
