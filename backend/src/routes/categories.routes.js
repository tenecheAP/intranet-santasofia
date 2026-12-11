const { Router } = require('express');
const router = Router();
const categoriesController = require('../controllers/categories.controller');
const { verifyToken, requirePermission } = require('../middleware/auth.middleware');

router.get('/', categoriesController.getAll);
router.post('/', verifyToken, requirePermission('documental'), categoriesController.create);
router.put('/:id', verifyToken, requirePermission('documental'), categoriesController.update);
router.delete('/:id', verifyToken, requirePermission('documental'), categoriesController.remove);

module.exports = router;
