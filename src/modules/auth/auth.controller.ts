import { Request, Response } from 'express';
import { authService, AuthError } from './auth.service';

// ============================================================================
// CONTROLADOR DE AUTENTICACIÓN Y SEGURIDAD DE CUENTA
// ============================================================================

export class AuthController {
  /**
   * POST /api/v1/auth/login
   * Recibe `documento` y `password` (y opcionalmente `centro_vida_id`).
   */
  async login(req: Request, res: Response): Promise<void> {
    try {
      const { documento, password, centro_vida_id } = req.body;

      // Validaciones estrictas de entrada
      if (
        !documento ||
        typeof documento !== 'string' ||
        documento.trim().length < 4 ||
        !password ||
        typeof password !== 'string'
      ) {
        res.status(400).json({
          ok: false,
          message: 'Datos de entrada inválidos: Debe enviar documento y contraseña válidos.',
        });
        return;
      }

      const resultado = await authService.login({
        documento,
        password,
        centro_vida_id: typeof centro_vida_id === 'string' ? centro_vida_id : undefined,
      });

      res.status(200).json({
        ok: true,
        message: 'Inicio de sesión exitoso.',
        data: resultado,
      });
    } catch (error) {
      if (error instanceof AuthError) {
        res.status(error.statusCode).json({
          ok: false,
          message: error.message,
        });
        return;
      }

      console.error('[AuthController.login Error]:', error);
      res.status(500).json({
        ok: false,
        message: 'Error interno al procesar el inicio de sesión.',
      });
    }
  }

  /**
   * PATCH /api/v1/auth/cambiar-password
   * Permite al usuario autenticado actualizar su propia contraseña.
   */
  async cambiarPasswordPropia(req: Request, res: Response): Promise<void> {
    try {
      const usuarioId = req.usuarioId;
      const centroVidaId = req.centro_vida_id;

      if (!usuarioId || !centroVidaId) {
        res.status(401).json({
          ok: false,
          message: 'No autenticado: Contexto de sesión no válido.',
        });
        return;
      }

      const { password_actual, password_nueva } = req.body;

      if (
        !password_actual ||
        typeof password_actual !== 'string' ||
        !password_nueva ||
        typeof password_nueva !== 'string'
      ) {
        res.status(400).json({
          ok: false,
          message:
            'Datos inválidos: Debe proporcionar password_actual y password_nueva.',
        });
        return;
      }

      await authService.cambiarPasswordPropia(
        usuarioId,
        centroVidaId,
        password_actual,
        password_nueva
      );

      res.status(200).json({
        ok: true,
        message: 'Su contraseña ha sido actualizada exitosamente.',
      });
    } catch (error) {
      if (error instanceof AuthError) {
        res.status(error.statusCode).json({
          ok: false,
          message: error.message,
        });
        return;
      }

      console.error('[AuthController.cambiarPasswordPropia Error]:', error);
      res.status(500).json({
        ok: false,
        message: 'Error interno al actualizar la contraseña.',
      });
    }
  }

  /**
   * GET /api/v1/auth/me
   * Retorna el perfil del usuario autenticado y sus áreas asignadas.
   */
  async obtenerPerfil(req: Request, res: Response): Promise<void> {
    try {
      const usuarioId = req.usuarioId;
      const centroVidaId = req.centro_vida_id;

      if (!usuarioId || !centroVidaId) {
        res.status(401).json({
          ok: false,
          message: 'No autenticado: Contexto de sesión no válido.',
        });
        return;
      }

      const perfil = await authService.obtenerPerfilPropio(
        usuarioId,
        centroVidaId
      );

      res.status(200).json({
        ok: true,
        data: perfil,
      });
    } catch (error) {
      if (error instanceof AuthError) {
        res.status(error.statusCode).json({
          ok: false,
          message: error.message,
        });
        return;
      }

      console.error('[AuthController.obtenerPerfil Error]:', error);
      res.status(500).json({
        ok: false,
        message: 'Error interno al obtener el perfil del usuario.',
      });
    }
  }
}

export const authController = new AuthController();
