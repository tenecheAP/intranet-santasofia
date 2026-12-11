const { Router } = require('express');
const router = Router();
const documentsController = require('../controllers/documents.controller');

const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure uploads directory exists
const uploadDir = 'uploads/documents/';
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// Configure Multer
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        // Use only timestamp for shorter filenames
        cb(null, Date.now() + path.extname(file.originalname));
    }
});

const upload = multer({ storage: storage });

const { verifyToken, requirePermission } = require('../middleware/auth.middleware');

const checkDocumentCategoryPermission = (req, res, next) => {
    if (req.user.rol === 'superuser') return next();
    const allowed = req.user.permisos?.categorias_documentos || [];
    if (allowed.includes('*')) return next();
    const reqCat = req.body.categoria;
    if (reqCat && !allowed.includes(reqCat)) {
        return res.status(403).json({
            error: `No tienes permiso para cargar o modificar documentos en la categoría: ${reqCat}`
        });
    }
    next();
};

router.get('/', documentsController.getAll);
router.post('/', verifyToken, requirePermission('documental'), upload.single('archivo'), checkDocumentCategoryPermission, documentsController.create);
router.put('/:id', verifyToken, requirePermission('documental'), upload.single('archivo'), checkDocumentCategoryPermission, documentsController.update);
router.delete('/:id', verifyToken, requirePermission('documental'), documentsController.remove);

module.exports = router;
