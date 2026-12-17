const { Router } = require('express');
const router = Router();
const configController = require('../controllers/config.controller');
const { verifyToken, requireSuperuser } = require('../middleware/auth.middleware');

// Público: lectura de la configuración (el Header la usa para mostrar el icono).
router.get('/:clave', configController.getConfig);

// Solo superusuario: editar la configuración.
router.put('/:clave', verifyToken, requireSuperuser, configController.updateConfig);

module.exports = router;
