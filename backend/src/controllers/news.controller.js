const pool = require('../db/pool');
const { seleccionarDestacadas } = require('../utils/noticias');
const { validateBloques, contieneTipoBloque } = require('../utils/bloques');

// Parsea y valida el campo 'bloques' (acepta JSON string o array). Devuelve null si no venía.
function parseBloques(raw) {
    let val = raw;
    if (typeof raw === 'string') {
        try { val = JSON.parse(raw); } catch { return { ok: false, bloques: [], errors: ['bloques no es JSON válido'] }; }
    }
    return validateBloques(val);
}

const getAllNews = async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM noticias ORDER BY fecha_publicacion DESC, created_at DESC');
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
    const { titulo, contenido, fecha_publicacion, autor, resumen } = req.body;
    let imagen_url = req.body.imagen_url || '';

    // Editor por bloques: valida y normaliza si vino el campo (string JSON o array).
    let bloques = [];
    if (req.body.bloques !== undefined) {
        const parsed = parseBloques(req.body.bloques);
        if (!parsed.ok) {
            return res.status(400).json({ error: 'Bloques inválidos: ' + parsed.errors.join(' ') });
        }
        bloques = parsed.bloques;
    }
    const esSuper = req.user && req.user.rol === 'superuser';
    if (!esSuper && contieneTipoBloque(bloques, 'html')) {
        return res.status(403).json({ error: 'El bloque HTML solo está disponible para superusuario.' });
    }

    if (req.file) {
        imagen_url = `/uploads/news/${req.file.filename}`;
    }

    // El contenido (HTML) sigue siendo obligatorio en la tabla: si vienen bloques pero
    // no contenido plano, guardamos el contenido tal cual (el render usa bloques).
    if (!titulo || (!contenido && bloques.length === 0)) {
        return res.status(400).json({ error: 'El título y el contenido (o al menos un bloque) son obligatorios.' });
    }

    try {
        const result = await pool.query(
            'INSERT INTO noticias (titulo, contenido, resumen, bloques, imagen_url, fecha_publicacion, autor) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
            [titulo, contenido || '', resumen || null, JSON.stringify(bloques), imagen_url, fecha_publicacion || new Date(), autor]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Error creating news:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

const updateNews = async (req, res) => {
    const { id } = req.params;
    const { titulo, contenido, fecha_publicacion, autor, resumen } = req.body;

    try {
        const current = await pool.query('SELECT * FROM noticias WHERE id = $1', [id]);
        if (current.rows.length === 0) {
            return res.status(404).json({ error: 'News not found' });
        }
        const fila = current.rows[0];

        // Prioridad: 1) archivo subido, 2) URL externa del body, 3) imagen actual
        let imagen_url = fila.imagen_url;
        if (req.file) {
            imagen_url = `/uploads/news/${req.file.filename}`;
        } else if (req.body.imagen_url) {
            imagen_url = req.body.imagen_url;
        }

        // Bloques: solo se actualizan si el campo viene en la petición.
        let bloques = Array.isArray(fila.bloques) ? fila.bloques : [];
        if (req.body.bloques !== undefined) {
            const parsed = parseBloques(req.body.bloques);
            if (!parsed.ok) {
                return res.status(400).json({ error: 'Bloques inválidos: ' + parsed.errors.join(' ') });
            }
            bloques = parsed.bloques;
            const esSuper = req.user && req.user.rol === 'superuser';
            if (!esSuper && contieneTipoBloque(bloques, 'html')) {
                return res.status(403).json({ error: 'El bloque HTML solo está disponible para superusuario.' });
            }
        }

        const newTitulo = titulo !== undefined ? titulo : fila.titulo;
        const newContenido = contenido !== undefined ? contenido : fila.contenido;
        const newResumen = resumen !== undefined ? (resumen || null) : fila.resumen;
        const newFecha = fecha_publicacion || fila.fecha_publicacion;
        const newAutor = autor !== undefined ? autor : fila.autor;

        const result = await pool.query(
            'UPDATE noticias SET titulo = $1, contenido = $2, resumen = $3, bloques = $4, imagen_url = $5, fecha_publicacion = $6, autor = $7 WHERE id = $8 RETURNING *',
            [newTitulo, newContenido || '', newResumen, JSON.stringify(bloques), imagen_url, newFecha, newAutor, id]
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

/* ============================================================
   Plantillas de noticias (para el editor por bloques)
   ============================================================ */

const getPlantillas = async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM plantillas_noticias ORDER BY id ASC');
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching plantillas:', error);
        res.status(500).json({ error: 'Error al obtener las plantillas' });
    }
};

const createPlantilla = async (req, res) => {
    const { nombre, descripcion } = req.body;
    if (!nombre || !String(nombre).trim()) {
        return res.status(400).json({ error: 'El nombre de la plantilla es obligatorio.' });
    }
    const parsed = parseBloques(req.body.bloques !== undefined ? req.body.bloques : []);
    if (!parsed.ok) {
        return res.status(400).json({ error: 'Bloques inválidos: ' + parsed.errors.join(' ') });
    }
    const esSuper = req.user && req.user.rol === 'superuser';
    if (!esSuper && contieneTipoBloque(parsed.bloques, 'html')) {
        return res.status(403).json({ error: 'El bloque HTML solo está disponible para superusuario.' });
    }
    try {
        const result = await pool.query(
            'INSERT INTO plantillas_noticias (nombre, descripcion, bloques, creada_por) VALUES ($1, $2, $3, $4) RETURNING *',
            [String(nombre).trim().slice(0, 120), (descripcion || '').slice(0, 255), JSON.stringify(parsed.bloques), (req.user && req.user.nombre) || (req.user && req.user.username) || 'Admin']
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Error creating plantilla:', error);
        res.status(500).json({ error: 'Error al guardar la plantilla' });
    }
};

const deletePlantilla = async (req, res) => {
    const { id } = req.params;
    try {
        const result = await pool.query('DELETE FROM plantillas_noticias WHERE id = $1 RETURNING *', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Plantilla no encontrada' });
        }
        res.json({ message: 'Plantilla eliminada correctamente' });
    } catch (error) {
        console.error('Error deleting plantilla:', error);
        res.status(500).json({ error: 'Error al eliminar la plantilla' });
    }
};

const updatePlantilla = async (req, res) => {
    const { id } = req.params;
    const { nombre, descripcion } = req.body;
    if (nombre !== undefined && !String(nombre).trim()) {
        return res.status(400).json({ error: 'El nombre de la plantilla no puede estar vacío.' });
    }
    try {
        const current = await pool.query('SELECT * FROM plantillas_noticias WHERE id = $1', [id]);
        if (current.rows.length === 0) {
            return res.status(404).json({ error: 'Plantilla no encontrada' });
        }
        const fila = current.rows[0];

        // Los bloques solo se actualizan si el campo viene en la petición.
        let bloques = Array.isArray(fila.bloques) ? fila.bloques : [];
        if (req.body.bloques !== undefined) {
            const parsed = parseBloques(req.body.bloques);
            if (!parsed.ok) {
                return res.status(400).json({ error: 'Bloques inválidos: ' + parsed.errors.join(' ') });
            }
            bloques = parsed.bloques;
            const esSuper = req.user && req.user.rol === 'superuser';
            if (!esSuper && contieneTipoBloque(bloques, 'html')) {
                return res.status(403).json({ error: 'El bloque HTML solo está disponible para superusuario.' });
            }
        }

        const newNombre = nombre !== undefined ? String(nombre).trim().slice(0, 120) : fila.nombre;
        const newDesc = descripcion !== undefined ? String(descripcion).slice(0, 255) : fila.descripcion;

        const result = await pool.query(
            'UPDATE plantillas_noticias SET nombre = $1, descripcion = $2, bloques = $3 WHERE id = $4 RETURNING *',
            [newNombre, newDesc, JSON.stringify(bloques), id]
        );
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error updating plantilla:', error);
        res.status(500).json({ error: 'Error al actualizar la plantilla' });
    }
};

module.exports = {
    getAllNews,
    getNewsById,
    getDestacadas,
    createNews,
    updateNews,
    deleteNews,
    getPlantillas,
    createPlantilla,
    updatePlantilla,
    deletePlantilla
};
