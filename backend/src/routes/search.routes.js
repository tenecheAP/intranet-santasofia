const { Router } = require('express');
const router = Router();
const { search } = require('../controllers/search.controller');

// GET /search?q=termino&limit=5
router.get('/', search);

module.exports = router;

