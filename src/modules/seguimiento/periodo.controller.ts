import { Request, Response } from 'express';
import {
  periodoService,
  SeguimientoError,
  AbrirPeriodoDTO,
  AsignarPlanAtencionDTO,
} from './periodo.service';
import { progresoService } from './progreso.service';

// ============================================================================
// CONTROLADOR DE SEGUIMIENTO MENSUAL (PERÍODOS, PLANES, PROGRESO Y DASHBOARD)
// ============================================================================

export class PeriodoController {
  /**
   * POST /api/v1/seguimiento/periodos
   * Abre un nuevo período mensual (Solo Coordinador / Administrador del Centro).
   */
  async abrirPeriodo(req: Request, res: Response): Promise<void> {
    try {
      const centroVidaId = req.centro_vida_id;
      const usuarioId = req.usuarioId;

      if (!centroVidaId || !usuarioId) {
        res.status(401).json({ ok: false, message: 'Contexto de autenticación no válido.' });
        return;
      }

      const { anio_mes, nombre } = req.body as AbrirPeriodoDTO;

      if (!anio_mes || typeof anio_mes !== 'string') {
        res.status(400).json({
          ok: false,
          message: 'El campo anio_mes es obligatorio (ejemplo: "2026-11").',
        });
        return;
      }

      const periodo = await periodoService.abrirPeriodoMensual(centroVidaId, usuarioId, {
        anio_mes,
        nombre,
      });

      res.status(201).json({
        ok: true,
        message: 'Período mensual abierto exitosamente.',
        data: periodo,
      });
    } catch (error) {
      if (error instanceof SeguimientoError) {
        res.status(error.statusCode).json({ ok: false, message: error.message });
        return;
      }
      console.error('[PeriodoController.abrirPeriodo Error]:', error);
      res.status(500).json({ ok: false, message: 'Error interno al abrir el período mensual.' });
    }
  }

  /**
   * PATCH /api/v1/seguimiento/periodos/:id/cerrar
   * Cierra un período mensual, registra `fecha_cierre` y escribe en `AuditLog` (Solo Coordinador/Admin).
   */
  async cerrarPeriodo(req: Request, res: Response): Promise<void> {
    try {
      const centroVidaId = req.centro_vida_id;
      const usuarioId = req.usuarioId;

      if (!centroVidaId || !usuarioId) {
        res.status(401).json({ ok: false, message: 'Contexto de autenticación no válido.' });
        return;
      }

      const periodoCerrado = await periodoService.cerrarPeriodoMensual(
        centroVidaId,
        req.params.id,
        usuarioId
      );

      res.status(200).json({
        ok: true,
        message: `El período mensual ${periodoCerrado.anio_mes} ha sido CERRADO exitosamente.`,
        data: periodoCerrado,
      });
    } catch (error) {
      if (error instanceof SeguimientoError) {
        res.status(error.statusCode).json({ ok: false, message: error.message });
        return;
      }
      console.error('[PeriodoController.cerrarPeriodo Error]:', error);
      res.status(500).json({ ok: false, message: 'Error interno al cerrar el período mensual.' });
    }
  }

  /**
   * GET /api/v1/seguimiento/periodos
   * Lista los períodos mensuales del Centro de Vida.
   */
  async listarPeriodos(req: Request, res: Response): Promise<void> {
    try {
      const centroVidaId = req.centro_vida_id;
      if (!centroVidaId) {
        res.status(401).json({ ok: false, message: 'Contexto de Centro de Vida no encontrado.' });
        return;
      }

      const periodos = await periodoService.listarPeriodos(centroVidaId);

      res.status(200).json({
        ok: true,
        total: periodos.length,
        data: periodos,
      });
    } catch (error) {
      console.error('[PeriodoController.listarPeriodos Error]:', error);
      res.status(500).json({ ok: false, message: 'Error interno al listar períodos mensuales.' });
    }
  }

  /**
   * POST /api/v1/seguimiento/planes
   * Asigna las Áreas de Atención obligatorias para un Adulto Mayor en un Período Mensual.
   */
  async asignarPlan(req: Request, res: Response): Promise<void> {
    try {
      const centroVidaId = req.centro_vida_id;
      if (!centroVidaId) {
        res.status(401).json({ ok: false, message: 'Contexto de Centro de Vida no encontrado.' });
        return;
      }

      const { adulto_mayor_id, periodo_mensual_id, areas_ids, observacion } =
        req.body as AsignarPlanAtencionDTO;

      if (
        !adulto_mayor_id ||
        typeof adulto_mayor_id !== 'string' ||
        !periodo_mensual_id ||
        typeof periodo_mensual_id !== 'string' ||
        !Array.isArray(areas_ids) ||
        areas_ids.length === 0
      ) {
        res.status(400).json({
          ok: false,
          message:
            'Datos inválidos: adulto_mayor_id, periodo_mensual_id y un arreglo no vacío areas_ids son obligatorios.',
        });
        return;
      }

      const resultado = await periodoService.asignarPlanAtencion(centroVidaId, {
        adulto_mayor_id,
        periodo_mensual_id,
        areas_ids,
        observacion,
      });

      res.status(201).json({
        ok: true,
        message: 'Plan de atención mensual asignado en estado PENDIENTE.',
        data: resultado,
      });
    } catch (error) {
      if (error instanceof SeguimientoError) {
        res.status(error.statusCode).json({ ok: false, message: error.message });
        return;
      }
      console.error('[PeriodoController.asignarPlan Error]:', error);
      res.status(500).json({ ok: false, message: 'Error interno al asignar el plan de atención.' });
    }
  }

  /**
   * GET /api/v1/seguimiento/progreso/:adultoMayorId/:periodoMensualId
   * Consulta el estado de avance mensual y porcentaje de completitud de un Adulto Mayor.
   */
  async consultarProgresoMes(req: Request, res: Response): Promise<void> {
    try {
      const centroVidaId = req.centro_vida_id;
      if (!centroVidaId) {
        res.status(401).json({ ok: false, message: 'Contexto de Centro de Vida no encontrado.' });
        return;
      }

      const { adultoMayorId, periodoMensualId } = req.params;

      const progreso = await progresoService.consultarEstadoMes(
        centroVidaId,
        adultoMayorId,
        periodoMensualId
      );

      res.status(200).json({
        ok: true,
        data: progreso,
      });
    } catch (error) {
      if (error instanceof SeguimientoError) {
        res.status(error.statusCode).json({ ok: false, message: error.message });
        return;
      }
      console.error('[PeriodoController.consultarProgresoMes Error]:', error);
      res.status(500).json({
        ok: false,
        message: 'Error interno al consultar el progreso mensual del adulto mayor.',
      });
    }
  }

  /**
   * GET /api/v1/seguimiento/dashboard/resumen-mes/:periodoMensualId
   * Retorna métricas globales del período mensual para la pantalla de inicio (Dashboard).
   */
  async obtenerDashboardResumenMes(req: Request, res: Response): Promise<void> {
    try {
      const centroVidaId = req.centro_vida_id;
      if (!centroVidaId) {
        res.status(401).json({ ok: false, message: 'Contexto de Centro de Vida no encontrado.' });
        return;
      }

      const { periodoMensualId } = req.params;

      const resumen = await progresoService.obtenerResumenDashboardMes(
        centroVidaId,
        periodoMensualId
      );

      res.status(200).json({
        ok: true,
        data: resumen,
      });
    } catch (error) {
      if (error instanceof SeguimientoError) {
        res.status(error.statusCode).json({ ok: false, message: error.message });
        return;
      }
      console.error('[PeriodoController.obtenerDashboardResumenMes Error]:', error);
      res.status(500).json({
        ok: false,
        message: 'Error interno al generar el resumen del dashboard mensual.',
      });
    }
  }
}

export const periodoController = new PeriodoController();
