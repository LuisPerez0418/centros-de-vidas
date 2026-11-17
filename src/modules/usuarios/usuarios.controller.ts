import { Request, Response } from 'express';
import { usuariosService, UsuarioError } from './usuarios.service';

// ============================================================================
// CONTROLADOR DE USUARIOS / PROFESIONALES
// ============================================================================

export class UsuariosController {
  /**
   * POST /api/v1/usuarios
   * Crea un nuevo profesional o usuario en el Centro de Vida (Solo Administradores).
   */
  async create(req: Request, res: Response): Promise<void> {
    try {
      const centroVidaId = req.centro_vida_id;
      if (!centroVidaId) {
        res.status(401).json({ ok: false, message: 'Contexto de Centro de Vida no encontrado.' });
        return;
      }

      const { nombre_completo, email, documento } = req.body;

      if (
        !nombre_completo ||
        typeof nombre_completo !== 'string' ||
        !email ||
        typeof email !== 'string' ||
        !documento ||
        typeof documento !== 'string'
      ) {
        res.status(400).json({
          ok: false,
          message: 'Datos inválidos: nombre_completo, email y documento son obligatorios.',
        });
        return;
      }

      const nuevoUsuario = await usuariosService.create(centroVidaId, req.body);

      res.status(201).json({
        ok: true,
        message: 'Profesional registrado exitosamente.',
        data: nuevoUsuario,
      });
    } catch (error) {
      if (error instanceof UsuarioError) {
        res.status(error.statusCode).json({ ok: false, message: error.message });
        return;
      }
      console.error('[UsuariosController.create Error]:', error);
      res.status(500).json({ ok: false, message: 'Error interno al crear el profesional.' });
    }
  }

  /**
   * GET /api/v1/usuarios
   * Lista los usuarios/profesionales del Centro de Vida.
   */
  async findAll(req: Request, res: Response): Promise<void> {
    try {
      const centroVidaId = req.centro_vida_id;
      if (!centroVidaId) {
        res.status(401).json({ ok: false, message: 'Contexto de Centro de Vida no encontrado.' });
        return;
      }

      const soloActivos = req.query.solo_activos === 'true';
      const usuarios = await usuariosService.findAll(centroVidaId, soloActivos);

      res.status(200).json({
        ok: true,
        total: usuarios.length,
        data: usuarios,
      });
    } catch (error) {
      console.error('[UsuariosController.findAll Error]:', error);
      res.status(500).json({ ok: false, message: 'Error interno al listar los profesionales.' });
    }
  }

  /**
   * GET /api/v1/usuarios/:id
   * Obtiene el detalle de un profesional del Centro de Vida.
   */
  async findOne(req: Request, res: Response): Promise<void> {
    try {
      const centroVidaId = req.centro_vida_id;
      if (!centroVidaId) {
        res.status(401).json({ ok: false, message: 'Contexto de Centro de Vida no encontrado.' });
        return;
      }

      const usuario = await usuariosService.findOne(centroVidaId, req.params.id);

      res.status(200).json({
        ok: true,
        data: usuario,
      });
    } catch (error) {
      if (error instanceof UsuarioError) {
        res.status(error.statusCode).json({ ok: false, message: error.message });
        return;
      }
      console.error('[UsuariosController.findOne Error]:', error);
      res.status(500).json({ ok: false, message: 'Error interno al obtener el profesional.' });
    }
  }

  /**
   * PATCH /api/v1/usuarios/:id
   * Actualiza los datos o áreas asignadas de un profesional.
   */
  async update(req: Request, res: Response): Promise<void> {
    try {
      const centroVidaId = req.centro_vida_id;
      if (!centroVidaId) {
        res.status(401).json({ ok: false, message: 'Contexto de Centro de Vida no encontrado.' });
        return;
      }

      const actualizado = await usuariosService.update(centroVidaId, req.params.id, req.body);

      res.status(200).json({
        ok: true,
        message: 'Profesional actualizado correctamente.',
        data: actualizado,
      });
    } catch (error) {
      if (error instanceof UsuarioError) {
        res.status(error.statusCode).json({ ok: false, message: error.message });
        return;
      }
      console.error('[UsuariosController.update Error]:', error);
      res.status(500).json({ ok: false, message: 'Error interno al actualizar el profesional.' });
    }
  }

  /**
   * PATCH /api/v1/usuarios/:id/suspender
   * Desactiva (Soft Delete) o reactiva a un profesional sin eliminar su historial clínico.
   */
  async suspender(req: Request, res: Response): Promise<void> {
    try {
      const centroVidaId = req.centro_vida_id;
      const usuarioEjecutorId = req.usuarioId;

      if (!centroVidaId || !usuarioEjecutorId) {
        res.status(401).json({ ok: false, message: 'Contexto de autenticación incompleto.' });
        return;
      }

      // Por defecto desactiva (`activo = false`), o permite enviar `{ activo: true }` para reactivar
      const nuevoEstadoActivo =
        typeof req.body?.activo === 'boolean' ? req.body.activo : false;

      const resultado = await usuariosService.cambiarEstadoActivo(
        centroVidaId,
        req.params.id,
        usuarioEjecutorId,
        nuevoEstadoActivo
      );

      res.status(200).json({
        ok: true,
        message: nuevoEstadoActivo
          ? 'Profesional reactivado exitosamente.'
          : 'Profesional suspendido (inactivado) exitosamente.',
        data: resultado,
      });
    } catch (error) {
      if (error instanceof UsuarioError) {
        res.status(error.statusCode).json({ ok: false, message: error.message });
        return;
      }
      console.error('[UsuariosController.suspender Error]:', error);
      res.status(500).json({ ok: false, message: 'Error interno al cambiar el estado del profesional.' });
    }
  }
}

export const usuariosController = new UsuariosController();
