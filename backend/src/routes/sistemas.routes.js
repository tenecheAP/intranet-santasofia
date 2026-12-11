const { Router } = require('express');
const router = Router();
const { getSistemas, createSistema, updateSistema, deleteSistema } = require('../controllers/sistemas.controller');
const { verifyToken, requirePermission } = require('../middleware/auth.middleware');

router.get('/sistemas', getSistemas);
router.post('/sistemas', verifyToken, requirePermission('sistemas'), createSistema);
router.put('/sistemas/:id', verifyToken, requirePermission('sistemas'), updateSistema);
router.delete('/sistemas/:id', verifyToken, requirePermission('sistemas'), deleteSistema);

module.exports = router;
