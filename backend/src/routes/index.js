const { Router } = require('express');
const router = Router();
const healthController = require('../controllers/health.controller');
const directoryRoutes = require('./directory.routes');
const sliderRoutes = require('./slider.routes');
const newsRoutes = require('./news.routes');
const documentsRoutes = require('./documents.routes');
const categoriesRoutes = require('./categories.routes');
const sistemasRoutes = require('./sistemas.routes');
const dbRoutes = require('./db.routes');
const analyticsRoutes = require('./analytics.routes');
const notificationsRoutes = require('./notifications.routes');
const authRoutes = require('./auth.routes');
const usersRoutes = require('./users.routes');
const pagesRoutes = require('./pages.routes');
const searchRoutes = require('./search.routes');
const mapaRoutes = require('./mapa.routes');

router.use('/auth', authRoutes);
router.use('/users', usersRoutes);
router.use('/pages', pagesRoutes);
router.use('/search', searchRoutes);
router.use('/mapa', mapaRoutes);
router.use('/directory', directoryRoutes);
router.use('/slider', sliderRoutes);
router.use('/news', newsRoutes);
router.use('/documents', documentsRoutes);
router.use('/categories', categoriesRoutes);
router.use('/db', dbRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/notifications', notificationsRoutes);
router.use(sistemasRoutes);
router.get('/health', healthController.health);
router.get('/gpc', (req, res) => {
  res.json({ items: [] });
});

module.exports = router;
