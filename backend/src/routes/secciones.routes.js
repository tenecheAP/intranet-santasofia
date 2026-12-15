const { Router } = require('express');
const router = Router();
const seccionesController = require('../controllers/secciones.controller');
const { verifyToken, requireSuperuser } = require('../middleware/auth.middleware');

// Público: el menú para la navegación
router.get('/', seccionesController.getMenu);

// Administración (solo superusuario)
router.use(verifyToken);
router.use(requireSuperuser);

router.get('/admin', seccionesController.getAllAdmin);

// Reordenar (declarar ANTES de /:id para que 'orden' no se tome como id)
router.put('/orden', seccionesController.reorderSecciones);
router.put('/items/orden', seccionesController.reorderItems);

router.post('/', seccionesController.createSeccion);
router.put('/:id', seccionesController.updateSeccion);
router.delete('/:id', seccionesController.deleteSeccion);

router.post('/:id/items', seccionesController.createItem);
router.put('/items/:itemId', seccionesController.updateItem);
router.delete('/items/:itemId', seccionesController.deleteItem);

module.exports = router;
