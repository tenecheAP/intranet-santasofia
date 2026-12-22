const { Router } = require('express');
const router = Router();
const sliderController = require('../controllers/slider.controller');
const multer = require('multer');
const path = require('path');

const fs = require('fs');

// Ensure uploads directory exists
const uploadDir = 'uploads/sliders/';
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// Configure Multer
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        // If file already exists, keep the original name to avoid duplicates
        if (fs.existsSync(path.join(uploadDir, file.originalname))) {
            cb(null, file.originalname);
        } else {
            cb(null, Date.now() + path.extname(file.originalname));
        }
    }
});

// Solo imágenes (evita subir documentos/ejecutables por error) y límite de peso.
const EXT_OK = /\.(png|jpe?g|gif|webp|bmp)$/i;
const MIME_OK = /^image\/(png|jpe?g|gif|webp|bmp)$/i;

const upload = multer({
    storage: storage,
    limits: { fileSize: 8 * 1024 * 1024 }, // 8MB máximo por imagen
    fileFilter: function (req, file, cb) {
        const permitido = EXT_OK.test(file.originalname); // allowlist por EXTENSIÓN (define cómo se sirve)
        if (permitido) return cb(null, true);
        cb(new Error('Solo se permiten imágenes (JPG, PNG, WebP, GIF o BMP).'));
    }
});

const { verifyToken, requirePermission } = require('../middleware/auth.middleware');

router.get('/', sliderController.getAll);
router.get('/:id', sliderController.getById);
router.post('/', verifyToken, requirePermission('slider'), upload.single('imagen'), sliderController.create);
router.put('/:id', verifyToken, requirePermission('slider'), upload.single('imagen'), sliderController.update);
router.delete('/:id', verifyToken, requirePermission('slider'), sliderController.remove);

module.exports = router;
