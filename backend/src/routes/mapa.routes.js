const { Router } = require('express');
const router = Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const mapaController = require('../controllers/mapa.controller');
const { verifyToken, requirePermission } = require('../middleware/auth.middleware');

const uploadDir = 'uploads/mapa/';
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
        const prefix = file.fieldname === 'pdf' ? 'caracterizacion_' : 'mapa_';
        cb(null, prefix + Date.now() + path.extname(file.originalname));
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 25 * 1024 * 1024 } // 25MB max
});

router.get('/', mapaController.getMapa);
router.put(
    '/',
    verifyToken,
    requirePermission('mapa'),
    upload.fields([
        { name: 'imagen', maxCount: 1 },
        { name: 'pdf', maxCount: 1 }
    ]),
    mapaController.updateMapa
);

module.exports = router;

