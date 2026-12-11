const { Router } = require('express');
const router = Router();
const dbController = require('../controllers/db.controller');
const { verifyToken, requireSuperuser } = require('../middleware/auth.middleware');
const multer = require('multer');
const path = require('path');

// Configure multer for temporary storage of restore files
const upload = multer({
    dest: 'uploads/temp/',
    fileFilter: (req, file, cb) => {
        if (path.extname(file.originalname).toLowerCase() === '.sql') {
            cb(null, true);
        } else {
            cb(new Error('Solo se permiten archivos .sql'));
        }
    }
});

// Rutas sensibles: solo superusuario autenticado (descarga/reemplazo total de la BD)
router.get('/backup', verifyToken, requireSuperuser, dbController.backup);
router.post('/restore', verifyToken, requireSuperuser, upload.single('backup'), dbController.restore);

module.exports = router;
