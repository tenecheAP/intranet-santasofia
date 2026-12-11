const { Router } = require('express');
const router = Router();
const usersController = require('../controllers/users.controller');
const { verifyToken, requireSuperuser } = require('../middleware/auth.middleware');

// Todas las rutas de administración de usuarios requieren token y rol 'superuser'
router.use(verifyToken);
router.use(requireSuperuser);

router.get('/', usersController.getAllUsers);
router.post('/', usersController.createUser);
router.put('/:id', usersController.updateUser);
router.put('/:id/password', usersController.resetPassword);
router.delete('/:id', usersController.deleteUser);

module.exports = router;

