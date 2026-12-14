const { Router } = require('express');
const router = Router();
const usersController = require('../controllers/users.controller');
const { verifyToken, requireSuperuser } = require('../middleware/auth.middleware');

// Accesos rápidos del propio usuario (cualquier usuario autenticado).
// Deben declararse ANTES del guard de superusuario de abajo.
router.get('/me/accesos-rapidos', verifyToken, usersController.getMisAccesos);
router.put('/me/accesos-rapidos', verifyToken, usersController.updateMisAccesos);

// Administración de usuarios (solo superusuario)
router.use(verifyToken);
router.use(requireSuperuser);

router.get('/', usersController.getAllUsers);
router.post('/', usersController.createUser);
router.put('/:id', usersController.updateUser);
router.put('/:id/password', usersController.resetPassword);
router.delete('/:id', usersController.deleteUser);

module.exports = router;
