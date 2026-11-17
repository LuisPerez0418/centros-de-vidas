import { Request, Response } from 'express';
import {
  centroVidaService,
  CentroVidaError,
  ActualizarMiCentroDTO,
  OnboardingCentroVidaDTO,
} from './centro-vida.service';

// ============================================================================
// CONTROLADOR DE CENTROS DE VIDA (TENANT)
// ============================================================================

export class CentroVidaController {
  /**
   * GET /api/v1/centros-vida/mi-centro
   * Retorna la información del Centro de Vida al que pertenece el usuario autenticado.
   */
  async obtenerMiCentro(req: Request, res: Response): Promise<void> {
    try {
      const centroVidaId = req.centro_vida_id;
      if (!centroVidaId) {
        res.status(401).json({ ok: false, message: 'Contexto de Centro de Vida no encontrado.' });
        return;
      }

      const centro = await centroVidaService.obtenerMiCentro(centroVidaId);

      res.status(200).json({
        ok: true,
        data: centro,
      });
    } catch (error) {
      if (error instanceof CentroVidaError) {
        res.status(error.statusCode).json({ ok: false, message: error.message });
        return;
      }
      console.error('[CentroVidaController.obtenerMiCentro Error]:', error);
      res.status(500).json({ ok: false, message: 'Error interno al obtener datos del Centro de Vida.' });
    }
  }

  /**
   * PATCH /api/v1/centros-vida/mi-centro
   * Actualiza los datos institucionales del Centro de Vida actual (Solo AdminCentro / SuperAdmin).
   */
  async actualizarMiCentro(req: Request, res: Response): Promise<void> {
    try {
      const centroVidaId = req.centro_vida_id;
      const usuarioId = req.usuarioId;

      if (!centroVidaId || !usuarioId) {
        res.status(401).json({ ok: false, message: 'Contexto de sesión no válido.' });
        return;
      }

      const actualizado = await centroVidaService.actualizarMiCentro(
        centroVidaId,
        usuarioId,
        req.body as ActualizarMiCentroDTO
      );

      res.status(200).json({
        ok: true,
        message: 'Datos del Centro de Vida actualizados correctamente.',
        data: actualizado,
      });
    } catch (error) {
      if (error instanceof CentroVidaError) {
        res.status(error.statusCode).json({ ok: false, message: error.message });
        return;
      }
      console.error('[CentroVidaController.actualizarMiCentro Error]:', error);
      res.status(500).json({ ok: false, message: 'Error interno al actualizar el Centro de Vida.' });
    }
  }

  /**
   * POST /api/v1/centros-vida/onboarding
   * Da de alta un nuevo Centro de Vida (Tenant) con su Administrador y 4 áreas iniciales (Solo SUPER_ADMIN).
   */
  async registrarNuevoTenant(req: Request, res: Response): Promise<void> {
    try {
      const {
        nombre,
        nit,
        admin_nombre_completo,
        admin_email,
        admin_documento,
      } = req.body as OnboardingCentroVidaDTO;

      if (
        !nombre ||
        typeof nombre !== 'string' ||
        !nit ||
        typeof nit !== 'string' ||
        !admin_nombre_completo ||
        typeof admin_nombre_completo !== 'string' ||
        !admin_email ||
        typeof admin_email !== 'string' ||
        !admin_documento ||
        typeof admin_documento !== 'string'
      ) {
        res.status(400).json({
          ok: false,
          message:
            'Datos incompletos: nombre, nit, admin_nombre_completo, admin_email y admin_documento son obligatorios.',
        });
        return;
      }

      const resultado = await centroVidaService.registrarNuevoTenant(
        req.body as OnboardingCentroVidaDTO
      );

      res.status(201).json({
        ok: true,
        message: 'Nuevo Centro de Vida (Tenant) creado e inicializado exitosamente.',
        data: resultado,
      });
    } catch (error) {
      if (error instanceof CentroVidaError) {
        res.status(error.statusCode).json({ ok: false, message: error.message });
        return;
      }
      console.error('[CentroVidaController.registrarNuevoTenant Error]:', error);
      res.status(500).json({
        ok: false,
        message: 'Error interno al registrar el nuevo Centro de Vida.',
      });
    }
  }
}

export const centroVidaController = new CentroVidaController();
