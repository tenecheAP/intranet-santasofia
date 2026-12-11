const { Router } = require('express');
const router = Router();
const pagesController = require('../controllers/pages.controller');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { verifyToken, requirePermission } = require('../middleware/auth.middleware');

const uploadDir = 'uploads/pages/';
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        const prefix = file.fieldname === 'adjuntos' ? 'doc_' : 'page_';
        cb(null, prefix + Date.now() + '_' + Math.round(Math.random() * 1e4) + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 20 * 1024 * 1024 } // 20MB max por archivo
});

const pageUploads = upload.fields([
    { name: 'imagen_portada', maxCount: 1 },
    { name: 'adjuntos', maxCount: 15 }
]);

// Rutas Públicas (Lectura)
router.get('/', pagesController.getAllPublic);
router.get('/slug/:slug', pagesController.getBySlug);

// Rutas Administrativas Protegidas
router.get('/admin/all', verifyToken, requirePermission('paginas'), pagesController.getAllAdmin);
router.post('/', verifyToken, requirePermission('paginas'), pageUploads, pagesController.createPage);
router.put('/:id', verifyToken, requirePermission('paginas'), pageUploads, pagesController.updatePage);
router.patch('/:id/toggle-status', verifyToken, requirePermission('paginas'), pagesController.toggleStatus);
router.delete('/:id', verifyToken, requirePermission('paginas'), pagesController.deletePage);

module.exports = router;
