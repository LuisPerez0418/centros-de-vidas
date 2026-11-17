import { Request, Response } from 'express';
import {
  valoracionService,
  ValoracionError,
  GuardarBorradorValoracionDTO,
} from './valoracion.service';

// ============================================================================
// CONTROLADOR DE VALORACIONES CLÍNICAS
// ============================================================================

export class ValoracionController {
  /**
   * GET /api/v1/valoraciones/:id
   * Obtiene el detalle de una valoración clínica por su ID (aislado por `centro_vida_id`).
   */
  async findOne(req: Request, res: Response): Promise<void> {
    try {
      const centroVidaId = req.centro_vida_id;
      if (!centroVidaId) {
        res.status(401).json({
          ok: false,
          message: 'Contexto de sesión Multi-tenant no válido.',
        });
        return;
      }

      const valoracion = await valoracionService.obtenerPorId(
        centroVidaId,
        req.params.id
      );

      res.status(200).json({
        ok: true,
        data: valoracion,
      });
    } catch (error) {
      if (error instanceof ValoracionError) {
        res.status(error.statusCode).json({
          ok: false,
          message: error.message,
        });
        return;
      }
      console.error('[ValoracionController.findOne Error]:', error);
      res.status(500).json({
        ok: false,
        message: 'Error interno al consultar la valoración clínica.',
      });
    }
  }

  /**
   * GET /api/v1/valoraciones/adulto/:adultoMayorId/periodo/:periodoMensualId
   * Lista todas las valoraciones de un adulto mayor en un período mensual específico.
   */
  async listarPorAdultoYPeriodo(req: Request, res: Response): Promise<void> {
    try {
      const centroVidaId = req.centro_vida_id;
      if (!centroVidaId) {
        res.status(401).json({
          ok: false,
          message: 'Contexto de sesión Multi-tenant no válido.',
        });
        return;
      }

      const { adultoMayorId, periodoMensualId } = req.params;

      const valoraciones = await valoracionService.listarPorAdultoYPeriodo(
        centroVidaId,
        adultoMayorId,
        periodoMensualId
      );

      res.status(200).json({
        ok: true,
        total: valoraciones.length,
        data: valoraciones,
      });
    } catch (error) {
      console.error('[ValoracionController.listarPorAdultoYPeriodo Error]:', error);
      res.status(500).json({
        ok: false,
        message: 'Error interno al listar las valoraciones del adulto mayor.',
      });
    }
  }

  /**
   * POST /api/v1/valoraciones/borrador
   * Guarda o actualiza una valoración en estado BORRADOR.
   * Si la valoración ya está FINALIZADA, retorna HTTP 400.
   * Si el profesional no tiene asignada el área de atención, retorna HTTP 403.
   */
  async guardarBorrador(req: Request, res: Response): Promise<void> {
    try {
      const centroVidaId = req.centro_vida_id;
      const profesionalId = req.usuarioId;

      if (!centroVidaId || !profesionalId) {
        res.status(401).json({
          ok: false,
          message: 'Contexto de sesión Multi-tenant no válido.',
        });
        return;
      }

      const {
        adulto_mayor_id,
        area_atencion_id,
        periodo_mensual_id,
        datos_clinicos,
        diagnostico,
        recomendaciones,
      } = req.body as GuardarBorradorValoracionDTO;

      if (
        !adulto_mayor_id ||
        typeof adulto_mayor_id !== 'string' ||
        !area_atencion_id ||
        typeof area_atencion_id !== 'string' ||
        !periodo_mensual_id ||
        typeof periodo_mensual_id !== 'string' ||
        !datos_clinicos ||
        typeof datos_clinicos !== 'object' ||
        Array.isArray(datos_clinicos)
      ) {
        res.status(400).json({
          ok: false,
          message:
            'Datos inválidos: adulto_mayor_id, area_atencion_id, periodo_mensual_id y el objeto JSON datos_clinicos son obligatorios.',
        });
        return;
      }

      const borrador = await valoracionService.guardarBorrador(
        centroVidaId,
        profesionalId,
        {
          adulto_mayor_id,
          area_atencion_id,
          periodo_mensual_id,
          datos_clinicos,
          diagnostico,
          recomendaciones,
        }
      );

      res.status(200).json({
        ok: true,
        message: 'Valoración guardada en estado BORRADOR.',
        data: borrador,
      });
    } catch (error) {
      if (error instanceof ValoracionError) {
        res.status(error.statusCode).json({
          ok: false,
          message: error.message,
        });
        return;
      }
      console.error('[ValoracionController.guardarBorrador Error]:', error);
      res.status(500).json({
        ok: false,
        message: 'Error interno al guardar el borrador de la valoración.',
      });
    }
  }

  /**
   * PATCH /api/v1/valoraciones/:id/finalizar
   * Cambia el estado de la valoración a FINALIZADA y bloquea ediciones futuras.
   */
  async finalizar(req: Request, res: Response): Promise<void> {
    try {
      const centroVidaId = req.centro_vida_id;
      const profesionalId = req.usuarioId;

      if (!centroVidaId || !profesionalId) {
        res.status(401).json({
          ok: false,
          message: 'Contexto de sesión Multi-tenant no válido.',
        });
        return;
      }

      const valoracionFinalizada = await valoracionService.finalizarValoracion(
        centroVidaId,
        profesionalId,
        req.params.id
      );

      res.status(200).json({
        ok: true,
        message: 'Valoración clínica FINALIZADA exitosamente.',
        data: valoracionFinalizada,
      });
    } catch (error) {
      if (error instanceof ValoracionError) {
        res.status(error.statusCode).json({
          ok: false,
          message: error.message,
        });
        return;
      }
      console.error('[ValoracionController.finalizar Error]:', error);
      res.status(500).json({
        ok: false,
        message: 'Error interno al finalizar la valoración clínica.',
      });
    }
  }
}

export const valoracionController = new ValoracionController();
