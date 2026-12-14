const { Router } = require('express');
const router = Router();
const { rateLimit } = require('express-rate-limit');
const authController = require('../controllers/auth.controller');
const { verifyToken } = require('../middleware/auth.middleware');

// --- Rate limit para el login (mitiga fuerza bruta) ---------------------
// Maximo 10 intentos fallidos por IP cada 15 minutos. Los logins exitosos
// no cuentan (skipSuccessfulRequests), para no bloquear a usuarios legitimos.
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: 10,                   // maximo 10 intentos por IP en la ventana
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    message: {
        error: 'Demasiados intentos de inicio de sesion. Intenta de nuevo en unos minutos.'
    }
});

router.post('/login', loginLimiter, authController.login);
router.get('/me', verifyToken, authController.getMe);
router.post('/change-password', verifyToken, authController.changePassword);

module.exports = router;
