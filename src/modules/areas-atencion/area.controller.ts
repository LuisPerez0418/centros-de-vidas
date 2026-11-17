import { Request, Response } from 'express';
import {
  areaService,
  AreaAtencionError,
  CrearAreaAtencionDTO,
  ActualizarAreaAtencionDTO,
} from './area.service';

// ============================================================================
// CONTROLADOR DE ÁREAS DE ATENCIÓN
// ============================================================================

export class AreaController {
  /**
   * POST /api/v1/areas-atencion
   * Crea una nueva área de atención en el catálogo del Centro de Vida (Solo Admin).
   */
  async create(req: Request, res: Response): Promise<void> {
    try {
      const centroVidaId = req.centro_vida_id;
      if (!centroVidaId) {
        res.status(401).json({ ok: false, message: 'Contexto de Centro de Vida no encontrado.' });
        return;
      }

      const { nombre, codigo, descripcion, obligatoria_por_defecto } =
        req.body as CrearAreaAtencionDTO;

      if (!nombre || typeof nombre !== 'string' || nombre.trim().length < 2) {
        res.status(400).json({
          ok: false,
          message: 'El campo nombre es obligatorio y debe tener al menos 2 caracteres.',
        });
        return;
      }

      const nuevaArea = await areaService.create(centroVidaId, {
        nombre,
        codigo,
        descripcion,
        obligatoria_por_defecto,
      });

      res.status(201).json({
        ok: true,
        message: 'Área de atención creada exitosamente.',
        data: nuevaArea,
      });
    } catch (error) {
      if (error instanceof AreaAtencionError) {
        res.status(error.statusCode).json({ ok: false, message: error.message });
        return;
      }
      console.error('[AreaController.create Error]:', error);
      res.status(500).json({ ok: false, message: 'Error interno al crear el área de atención.' });
    }
  }

  /**
   * GET /api/v1/areas-atencion
   * Lista el catálogo de áreas de atención del Centro de Vida.
   */
  async findAll(req: Request, res: Response): Promise<void> {
    try {
      const centroVidaId = req.centro_vida_id;
      if (!centroVidaId) {
        res.status(401).json({ ok: false, message: 'Contexto de Centro de Vida no encontrado.' });
        return;
      }

      const incluirInactivas = req.query.incluir_inactivas === 'true';
      const areas = await areaService.findAll(centroVidaId, incluirInactivas);

      res.status(200).json({
        ok: true,
        total: areas.length,
        data: areas,
      });
    } catch (error) {
      console.error('[AreaController.findAll Error]:', error);
      res.status(500).json({ ok: false, message: 'Error interno al listar áreas de atención.' });
    }
  }

  /**
   * GET /api/v1/areas-atencion/:id
   * Obtiene el detalle de un área de atención y sus profesionales activos.
   */
  async findOne(req: Request, res: Response): Promise<void> {
    try {
      const centroVidaId = req.centro_vida_id;
      if (!centroVidaId) {
        res.status(401).json({ ok: false, message: 'Contexto de Centro de Vida no encontrado.' });
        return;
      }

      const area = await areaService.findOne(centroVidaId, req.params.id);

      res.status(200).json({
        ok: true,
        data: area,
      });
    } catch (error) {
      if (error instanceof AreaAtencionError) {
        res.status(error.statusCode).json({ ok: false, message: error.message });
        return;
      }
      console.error('[AreaController.findOne Error]:', error);
      res.status(500).json({ ok: false, message: 'Error interno al obtener el área de atención.' });
    }
  }

  /**
   * PATCH /api/v1/areas-atencion/:id
   * Actualiza o activa/desactiva (Soft Delete) un área de atención.
   */
  async update(req: Request, res: Response): Promise<void> {
    try {
      const centroVidaId = req.centro_vida_id;
      if (!centroVidaId) {
        res.status(401).json({ ok: false, message: 'Contexto de Centro de Vida no encontrado.' });
        return;
      }

      const areaActualizada = await areaService.update(
        centroVidaId,
        req.params.id,
        req.body as ActualizarAreaAtencionDTO
      );

      res.status(200).json({
        ok: true,
        message: 'Área de atención actualizada correctamente.',
        data: areaActualizada,
      });
    } catch (error) {
      if (error instanceof AreaAtencionError) {
        res.status(error.statusCode).json({ ok: false, message: error.message });
        return;
      }
      console.error('[AreaController.update Error]:', error);
      res.status(500).json({ ok: false, message: 'Error interno al actualizar el área de atención.' });
    }
  }
}

export const areaController = new AreaController();
