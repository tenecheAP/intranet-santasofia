const pool = require('../db/pool');

/* ============================================================
   DIRECTORIO TELEFÓNICO — Controller
   ============================================================ */

/** GET /directory  — público, opcionalmente filtrado por ?area= y ?q= */
const getAll = async (req, res) => {
    const { area, q } = req.query;
    try {
        let sql = 'SELECT * FROM directorio WHERE 1=1';
        const params = [];

        if (area) {
            params.push(area);
            sql += ` AND area = $${params.length}`;
        }
        if (q) {
            params.push(`%${q.toLowerCase()}%`);
            sql += ` AND (LOWER(departamento) LIKE $${params.length} OR extension LIKE $${params.length})`;
        }

        sql += ' ORDER BY departamento ASC';
        const result = await pool.query(sql, params);
        res.json(result.rows);
    } catch (error) {
        console.error('[directory.getAll]', error);
        res.status(500).json({ error: 'Error al obtener el directorio' });
    }
};

/** GET /directory/areas  — lista de áreas únicas (para filtros) */
const getAreas = async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT DISTINCT area FROM directorio WHERE area IS NOT NULL AND area <> '' ORDER BY area ASC"
        );
        res.json(result.rows.map(r => r.area));
    } catch (error) {
        console.error('[directory.getAreas]', error);
        res.status(500).json({ error: 'Error al obtener las áreas' });
    }
};

/** POST /directory  — crea una extensión (requiere auth) */
const create = async (req, res) => {
    const { departamento, extension, area } = req.body;
    if (!departamento || !extension) {
        return res.status(400).json({ error: 'departamento y extension son requeridos' });
    }
    try {
        const result = await pool.query(
            'INSERT INTO directorio (departamento, extension, area) VALUES ($1, $2, $3) RETURNING *',
            [departamento.trim(), extension.trim(), area ? area.trim() : null]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('[directory.create]', error);
        res.status(500).json({ error: 'Error al crear la extensión' });
    }
};

/** PUT /directory/:id  — actualiza (requiere auth) */
const update = async (req, res) => {
    const { id } = req.params;
    const { departamento, extension, area } = req.body;
    if (!departamento || !extension) {
        return res.status(400).json({ error: 'departamento y extension son requeridos' });
    }
    try {
        const result = await pool.query(
            'UPDATE directorio SET departamento = $1, extension = $2, area = $3, updated_at = NOW() WHERE id = $4 RETURNING *',
            [departamento.trim(), extension.trim(), area ? area.trim() : null, id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Extensión no encontrada' });
        }
        res.json(result.rows[0]);
    } catch (error) {
        console.error('[directory.update]', error);
        res.status(500).json({ error: 'Error al actualizar la extensión' });
    }
};

/** DELETE /directory/:id  — elimina (requiere auth) */
const remove = async (req, res) => {
    const { id } = req.params;
    try {
        const result = await pool.query('DELETE FROM directorio WHERE id = $1 RETURNING *', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Extensión no encontrada' });
        }
        res.json({ message: 'Extensión eliminada correctamente' });
    } catch (error) {
        console.error('[directory.remove]', error);
        res.status(500).json({ error: 'Error al eliminar la extensión' });
    }
};

module.exports = { getAll, getAreas, create, update, remove };
