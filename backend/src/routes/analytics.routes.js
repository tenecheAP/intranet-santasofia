const { Router } = require('express');
const router = Router();
const { verifyToken, requirePermission } = require('../middleware/auth.middleware');
const analyticsController = require('../controllers/analytics.controller');

// Registro de visitas (público - acepta visitantes anónimos)
router.post('/track', analyticsController.trackVisit);

// Consultas de estadísticas (idealmente proteger con auth de admin)
router.get('/overview', verifyToken, requirePermission('analytics'), analyticsController.getOverview);
router.get('/top-pages', verifyToken, requirePermission('analytics'), analyticsController.getTopPages);
router.get('/visits-by-date', verifyToken, requirePermission('analytics'), analyticsController.getVisitsByDate);
router.get('/visits-by-hour', verifyToken, requirePermission('analytics'), analyticsController.getVisitsByHour);
router.get('/devices', verifyToken, requirePermission('analytics'), analyticsController.getDeviceStats);
router.get('/browsers', verifyToken, requirePermission('analytics'), analyticsController.getBrowserStats);
router.get('/active-users', verifyToken, requirePermission('analytics'), analyticsController.getActiveUsers);
router.get('/monthly-summary', verifyToken, requirePermission('analytics'), analyticsController.getMonthlySummary);

module.exports = router;
