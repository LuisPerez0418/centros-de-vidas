import { Router } from 'express';
import { authController } from './auth.controller';
import { verificarToken } from '../../middlewares/auth.middleware';

// ============================================================================
// RUTAS DEL MÓDULO DE AUTENTICACIÓN (/api/v1/auth)
// ============================================================================

const router = Router();

// Endpoint público para inicio de sesión
router.post('/login', (req, res) => authController.login(req, res));

// Endpoint protegido para consultar el perfil y áreas del usuario en sesión
router.get('/me', verificarToken, (req, res) =>
  authController.obtenerPerfil(req, res)
);

// Endpoint protegido para que el profesional o administrador cambie su propia contraseña
router.patch('/cambiar-password', verificarToken, (req, res) =>
  authController.cambiarPasswordPropia(req, res)
);

export default router;
