const { Router } = require('express');
const router = Router();
const notificationsController = require('../controllers/notifications.controller');
const { verifyToken, requirePermission } = require('../middleware/auth.middleware');

// Ruta pública para los toasts en el portal
router.get('/active', notificationsController.getActiveNotifications);

// Rutas de administración protegidas por rol o permiso
router.get('/', verifyToken, requirePermission('notificaciones'), notificationsController.getAllNotifications);
router.post('/', verifyToken, requirePermission('notificaciones'), notificationsController.createNotification);
router.put('/:id', verifyToken, requirePermission('notificaciones'), notificationsController.updateNotification);
router.patch('/:id/toggle', verifyToken, requirePermission('notificaciones'), notificationsController.toggleNotification);
router.delete('/:id', verifyToken, requirePermission('notificaciones'), notificationsController.deleteNotification);

module.exports = router;

