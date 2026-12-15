const pool = require('../db/pool');
const { seleccionarDestacadas } = require('../utils/noticias');

const getAllNews = async (req, res) => {
    try {
        console.log('Fetching all news...'); // Added logging
        const result = await pool.query('SELECT * FROM noticias ORDER BY fecha_publicacion DESC, created_at DESC');
        console.log(`Found ${result.rows.length} news items.`); // Added logging
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching news:', error);
        res.status(500).json({ error: 'Internal server error', details: error.message });
    }
};

const getNewsById = async (req, res) => {
    const { id } = req.params;
    try {
        const result = await pool.query('SELECT * FROM noticias WHERE id = $1', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'News not found' });
        }
        // Registrar la visita (no bloquea la respuesta)
        pool.query('UPDATE noticias SET visitas = COALESCE(visitas, 0) + 1 WHERE id = $1', [id]).catch(() => {});
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error fetching news:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

/**
 * Noticias destacadas para el Inicio: las más nuevas + las más visitadas.
 * GET /news/destacadas?limit=6
 */
const getDestacadas = async (req, res) => {
    const { limit } = req.query;
    try {
        const result = await pool.query('SELECT * FROM noticias ORDER BY fecha_publicacion DESC, created_at DESC');
        res.json(seleccionarDestacadas(result.rows, limit));
    } catch (error) {
        console.error('Error fetching destacadas:', error);
        res.status(500).json({ error: 'Error al obtener las noticias destacadas' });
    }
};

const createNews = async (req, res) => {
    const { titulo, contenido, fecha_publicacion, autor } = req.body;
    let imagen_url = req.body.imagen_url || '';

    if (req.file) {
        imagen_url = `/uploads/news/${req.file.filename}`;
    }
    try {
        const result = await pool.query(
            'INSERT INTO noticias (titulo, contenido, imagen_url, fecha_publicacion, autor) VALUES ($1, $2, $3, $4, $5) RETURNING *',
            [titulo, contenido, imagen_url, fecha_publicacion || new Date(), autor]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Error creating news:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

const updateNews = async (req, res) => {
    const { id } = req.params;
    const { titulo, contenido, fecha_publicacion, autor } = req.body;

    try {
        const current = await pool.query('SELECT * FROM noticias WHERE id = $1', [id]);
        if (current.rows.length === 0) {
            return res.status(404).json({ error: 'News not found' });
        }

        // Prioridad: 1) archivo subido, 2) URL externa del body, 3) imagen actual
        let imagen_url = current.rows[0].imagen_url;
        if (req.file) {
            imagen_url = `/uploads/news/${req.file.filename}`;
        } else if (req.body.imagen_url) {
            imagen_url = req.body.imagen_url;
        }

        const result = await pool.query(
            'UPDATE noticias SET titulo = $1, contenido = $2, imagen_url = $3, fecha_publicacion = $4, autor = $5 WHERE id = $6 RETURNING *',
            [titulo, contenido, imagen_url, fecha_publicacion || current.rows[0].fecha_publicacion, autor, id]
        );
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error updating news:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

const deleteNews = async (req, res) => {
    const { id } = req.params;
    try {
        const result = await pool.query('DELETE FROM noticias WHERE id = $1 RETURNING *', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'News not found' });
        }
        res.json({ message: 'News deleted successfully' });
    } catch (error) {
        console.error('Error deleting news:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

module.exports = {
    getAllNews,
    getNewsById,
    getDestacadas,
    createNews,
    updateNews,
    deleteNews
};
