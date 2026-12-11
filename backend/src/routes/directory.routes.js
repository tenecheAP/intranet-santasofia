const { Router } = require('express');
const router = Router();
const directoryController = require('../controllers/directory.controller');
const { verifyToken, requirePermission } = require('../middleware/auth.middleware');

// Rutas públicas
router.get('/', directoryController.getAll);
router.get('/areas', directoryController.getAreas);

// Rutas protegidas (requiere permiso 'directorio' o superuser)
router.post('/', verifyToken, requirePermission('directorio'), directoryController.create);
router.put('/:id', verifyToken, requirePermission('directorio'), directoryController.update);
router.delete('/:id', verifyToken, requirePermission('directorio'), directoryController.remove);

module.exports = router;
