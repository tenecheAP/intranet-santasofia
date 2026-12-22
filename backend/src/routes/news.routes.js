const { Router } = require('express');
const router = Router();
const newsController = require('../controllers/news.controller');

const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure uploads directory exists
const uploadDir = 'uploads/news/';
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// Configure Multer
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});

// Tipos permitidos (imágenes y documentos). Evita .js/.html/.svg/etc. (riesgo XSS).
const EXT_OK = /\.(png|jpe?g|gif|webp|bmp|pdf|docx?|xlsx?|pptx?|zip|rar|txt|csv)$/i;
const MIME_OK = /^(image\/(png|jpe?g|gif|webp|bmp)|application\/pdf|application\/msword|application\/vnd\.|application\/zip|application\/x-zip-compressed|text\/(plain|csv))$/i;

const upload = multer({
    storage: storage,
    limits: { fileSize: 20 * 1024 * 1024 }, // 20MB por archivo
    fileFilter: function (req, file, cb) {
        const permitido = EXT_OK.test(file.originalname); // allowlist por EXTENSIÓN (define cómo se sirve)
        if (permitido) return cb(null, true);
        cb(new Error('Tipo de archivo no permitido (solo imágenes y documentos).'));
    }
});

const { verifyToken, requirePermission } = require('../middleware/auth.middleware');

router.get('/', newsController.getAllNews);
router.get('/destacadas', newsController.getDestacadas);

// Plantillas de noticias — declaradas ANTES de '/:id' para que no las capture la ruta genérica.
router.get('/plantillas', newsController.getPlantillas);
router.post('/plantillas', verifyToken, requirePermission('noticias'), newsController.createPlantilla);
router.put('/plantillas/:id', verifyToken, requirePermission('noticias'), newsController.updatePlantilla);
router.delete('/plantillas/:id', verifyToken, requirePermission('noticias'), newsController.deletePlantilla);

// Subida de imágenes para el editor de bloques (devuelve la URL del archivo)
router.post('/upload-media', verifyToken, requirePermission('noticias'), upload.single('file'), (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'No se recibió ningún archivo.' });
    res.status(201).json({
        url: `/uploads/news/${req.file.filename}`,
        nombre: req.file.originalname,
        peso: req.file.size
    });
});

router.get('/:id', newsController.getNewsById);
router.post('/', verifyToken, requirePermission('noticias'), upload.single('imagen'), newsController.createNews);
router.put('/:id', verifyToken, requirePermission('noticias'), upload.single('imagen'), newsController.updateNews);
router.delete('/:id', verifyToken, requirePermission('noticias'), newsController.deleteNews);

module.exports = router;
