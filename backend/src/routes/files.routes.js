const { Router } = require('express');
const router = Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const filesController = require('../controllers/files.controller');
const { verifyToken, requireSuperuser } = require('../middleware/auth.middleware');

// Los archivos subidos pasan por temp/ y luego el controlador los mueve a su carpeta final.
const TMP_DIR = path.join(__dirname, '..', '..', 'uploads', 'temp');
if (!fs.existsSync(TMP_DIR)) fs.mkdirSync(TMP_DIR, { recursive: true });

const EXT_PERMITIDAS = new Set([
    'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'odt', 'ods', 'odp',
    'jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'tif', 'tiff',
    'mp4', 'mp3', 'wav', 'ogg', 'zip', 'rar', '7z', 'txt', 'csv', 'dwg', 'kmz', 'kml'
]);

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, TMP_DIR),
    filename: (req, file, cb) => cb(null, `up_${Date.now()}_${Math.round(Math.random() * 1e6)}${path.extname(file.originalname).toLowerCase()}`)
});

const upload = multer({
    storage,
    limits: { fileSize: 1024 * 1024 * 1024 }, // 1 GB
    fileFilter: (req, file, cb) => {
        const ext = path.extname(file.originalname).slice(1).toLowerCase();
        if (!EXT_PERMITIDAS.has(ext)) return cb(new Error('Tipo de archivo no permitido'));
        cb(null, true);
    }
});

// Envuelve upload.single para responder SIEMPRE JSON ante errores de multer
// (tipo no permitido, tamaño excedido, etc.).
const uploadSingle = (field) => (req, res, next) => {
    upload.single(field)(req, res, (err) => {
        if (err) return res.status(400).json({ error: err.message || 'Error al subir el archivo' });
        next();
    });
};

// Solo superusuario (gestor de archivos)
router.use(verifyToken, requireSuperuser);

router.get('/list', filesController.listar);
router.get('/arbol', filesController.arbol);
router.get('/buscar', filesController.buscar);
router.get('/referencias', filesController.referencias);
router.post('/carpeta', filesController.crearCarpeta);
router.post('/subir', uploadSingle('archivo'), filesController.subir);
router.put('/renombrar', filesController.renombrar);
router.put('/reemplazar', uploadSingle('archivo'), filesController.reemplazar);
router.delete('/eliminar', filesController.eliminar);

module.exports = router;
