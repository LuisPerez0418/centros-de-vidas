import { Request, Response } from 'express';
import { adultosService, AdultoMayorError } from './adultos.service';

// ============================================================================
// CONTROLADOR DE ADULTOS MAYORES
// ============================================================================

export class AdultosController {
  /**
   * POST /api/v1/adultos-mayores
   * Registra un nuevo adulto mayor en el Centro de Vida del usuario autenticado.
   */
  async create(req: Request, res: Response): Promise<void> {
    try {
      const centroVidaId = req.centro_vida_id;
      if (!centroVidaId) {
        res.status(401).json({ ok: false, message: 'Contexto de Centro de Vida no encontrado en la sesión.' });
        return;
      }

      const { numero_documento, nombres, apellidos, fecha_nacimiento } = req.body;

      if (
        !numero_documento ||
        typeof numero_documento !== 'string' ||
        !nombres ||
        typeof nombres !== 'string' ||
        !apellidos ||
        typeof apellidos !== 'string' ||
        !fecha_nacimiento
      ) {
        res.status(400).json({
          ok: false,
          message: 'Campos obligatorios faltantes: numero_documento, nombres, apellidos y fecha_nacimiento son requeridos.',
        });
        return;
      }

      const nuevoAdulto = await adultosService.create(centroVidaId, req.body);

      res.status(201).json({
        ok: true,
        message: 'Adulto mayor registrado exitosamente.',
        data: nuevoAdulto,
      });
    } catch (error) {
      if (error instanceof AdultoMayorError) {
        res.status(error.statusCode).json({ ok: false, message: error.message });
        return;
      }
      console.error('[AdultosController.create Error]:', error);
      res.status(500).json({ ok: false, message: 'Error interno al registrar el adulto mayor.' });
    }
  }

  /**
   * GET /api/v1/adultos-mayores
   * Lista los adultos mayores activos del Centro de Vida.
   */
  async findAll(req: Request, res: Response): Promise<void> {
    try {
      const centroVidaId = req.centro_vida_id;
      if (!centroVidaId) {
        res.status(401).json({ ok: false, message: 'Contexto de Centro de Vida no encontrado en la sesión.' });
        return;
      }

      const incluirInactivos = req.query.incluir_inactivos === 'true';
      const adultos = await adultosService.findAll(centroVidaId, incluirInactivos);

      res.status(200).json({
        ok: true,
        total: adultos.length,
        data: adultos,
      });
    } catch (error) {
      console.error('[AdultosController.findAll Error]:', error);
      res.status(500).json({ ok: false, message: 'Error interno al listar los adultos mayores.' });
    }
  }

  /**
   * GET /api/v1/adultos-mayores/:id
   * Obtiene un adulto mayor por ID dentro del mismo Centro de Vida.
   */
  async findOne(req: Request, res: Response): Promise<void> {
    try {
      const centroVidaId = req.centro_vida_id;
      if (!centroVidaId) {
        res.status(401).json({ ok: false, message: 'Contexto de Centro de Vida no encontrado en la sesión.' });
        return;
      }

      const adulto = await adultosService.findOne(centroVidaId, req.params.id);

      res.status(200).json({
        ok: true,
        data: adulto,
      });
    } catch (error) {
      if (error instanceof AdultoMayorError) {
        res.status(error.statusCode).json({ ok: false, message: error.message });
        return;
      }
      console.error('[AdultosController.findOne Error]:', error);
      res.status(500).json({ ok: false, message: 'Error interno al consultar el adulto mayor.' });
    }
  }

  /**
   * PATCH /api/v1/adultos-mayores/:id
   * Actualiza la información de un adulto mayor dentro del mismo Centro de Vida.
   */
  async update(req: Request, res: Response): Promise<void> {
    try {
      const centroVidaId = req.centro_vida_id;
      if (!centroVidaId) {
        res.status(401).json({ ok: false, message: 'Contexto de Centro de Vida no encontrado en la sesión.' });
        return;
      }

      const actualizado = await adultosService.update(centroVidaId, req.params.id, req.body);

      res.status(200).json({
        ok: true,
        message: 'Datos del adulto mayor actualizados correctamente.',
        data: actualizado,
      });
    } catch (error) {
      if (error instanceof AdultoMayorError) {
        res.status(error.statusCode).json({ ok: false, message: error.message });
        return;
      }
      console.error('[AdultosController.update Error]:', error);
      res.status(500).json({ ok: false, message: 'Error interno al actualizar el adulto mayor.' });
    }
  }
}

export const adultosController = new AdultosController();
