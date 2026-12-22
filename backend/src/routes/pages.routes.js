const { Router } = require('express');
const router = Router();
const pagesController = require('../controllers/pages.controller');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { verifyToken, requirePermission, optionalAuth } = require('../middleware/auth.middleware');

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

// Tipos permitidos en subidas (imágenes y documentos). Evita .js/.html/.svg/etc. (riesgo XSS).
const EXT_OK = /\.(png|jpe?g|gif|webp|bmp|pdf|docx?|xlsx?|pptx?|zip|rar|txt|csv)$/i;
const MIME_OK = /^(image\/(png|jpe?g|gif|webp|bmp)|application\/pdf|application\/msword|application\/vnd\.|application\/zip|application\/x-zip-compressed|text\/(plain|csv))$/i;

const upload = multer({
    storage: storage,
    limits: { fileSize: 20 * 1024 * 1024 }, // 20MB max por archivo
    fileFilter: function (req, file, cb) {
        const permitido = EXT_OK.test(file.originalname); // allowlist por EXTENSIÓN (define cómo se sirve)
        if (permitido) return cb(null, true);
        cb(new Error('Tipo de archivo no permitido (solo imágenes y documentos).'));
    }
});

const pageUploads = upload.fields([
    { name: 'imagen_portada', maxCount: 1 },
    { name: 'adjuntos', maxCount: 15 }
]);

// Rutas Públicas (Lectura)
router.get('/', pagesController.getAllPublic);
router.get('/slug/:slug', optionalAuth, pagesController.getBySlug);

// Rutas Administrativas Protegidas
router.get('/admin/all', verifyToken, requirePermission('paginas'), pagesController.getAllAdmin);
router.post('/', verifyToken, requirePermission('paginas'), pageUploads, pagesController.createPage);
router.put('/:id', verifyToken, requirePermission('paginas'), pageUploads, pagesController.updatePage);
router.patch('/:id/toggle-status', verifyToken, requirePermission('paginas'), pagesController.toggleStatus);
router.delete('/:id', verifyToken, requirePermission('paginas'), pagesController.deletePage);

// Subida de imágenes para el editor de bloques (devuelve la URL del archivo)
router.post('/upload-media', verifyToken, requirePermission('paginas'), upload.single('file'), (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'No se recibió ningún archivo.' });
    res.status(201).json({
        url: `/uploads/pages/${req.file.filename}`,
        nombre: req.file.originalname,
        peso: req.file.size
    });
});

module.exports = router;
