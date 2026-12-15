const pool = require('../db/pool');
const {
    normalizarSeccion,
    normalizarItem,
    normalizarOrden,
    SECCIONES_BASE,
} = require('../utils/menu');

/* ============================================================
   SECCIONES DE MENÚ Y SUS ITEMS
   ============================================================ */

/** GET /secciones — público: secciones activas con sus items activos (ordenados). */
const getMenu = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                s.id, s.slug, s.nombre, s.orden, s.activo,
                COALESCE(
                    json_agg(
                        json_build_object(
                            'id', i.id, 'titulo', i.titulo, 'url', i.url,
                            'orden', i.orden, 'activo', i.activo
                        ) ORDER BY i.orden, i.id
                    ) FILTER (WHERE i.id IS NOT NULL),
                    '[]'
                ) AS items
            FROM secciones_menu s
            LEFT JOIN menu_items i ON i.seccion_id = s.id AND i.activo = TRUE
            WHERE s.activo = TRUE
            GROUP BY s.id
            ORDER BY s.orden ASC, s.id ASC
        `);
        res.json(result.rows);
    } catch (error) {
        console.error('[secciones.getMenu]', error);
        res.status(500).json({ error: 'Error al obtener el menú' });
    }
};

/** GET /secciones/admin — todas las secciones (incl. inactivas) con todos los items. */
const getAllAdmin = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                s.id, s.slug, s.nombre, s.orden, s.activo,
                COALESCE(
                    json_agg(
                        json_build_object(
                            'id', i.id, 'titulo', i.titulo, 'url', i.url,
                            'orden', i.orden, 'activo', i.activo
                        ) ORDER BY i.orden, i.id
                    ) FILTER (WHERE i.id IS NOT NULL),
                    '[]'
                ) AS items
            FROM secciones_menu s
            LEFT JOIN menu_items i ON i.seccion_id = s.id
            GROUP BY s.id
            ORDER BY s.orden ASC, s.id ASC
        `);
        res.json(result.rows);
    } catch (error) {
        console.error('[secciones.getAllAdmin]', error);
        res.status(500).json({ error: 'Error al obtener las secciones' });
    }
};

/** POST /secciones — crear sección */
const createSeccion = async (req, res) => {
    const norm = normalizarSeccion(req.body);
    if (!norm.ok) return res.status(400).json({ error: norm.error });
    const { slug, nombre, orden, activo } = norm.value;

    try {
        const exists = await pool.query('SELECT id FROM secciones_menu WHERE LOWER(slug) = LOWER($1)', [slug]);
        if (exists.rows.length > 0) {
            return res.status(409).json({ error: `Ya existe una sección con el identificador "${slug}"` });
        }
        const result = await pool.query(
            'INSERT INTO secciones_menu (slug, nombre, orden, activo) VALUES ($1, $2, $3, $4) RETURNING *',
            [slug, nombre, orden, activo]
        );
        res.status(201).json({ ...result.rows[0], items: [] });
    } catch (error) {
        console.error('[secciones.createSeccion]', error);
        res.status(500).json({ error: 'Error al crear la sección' });
    }
};

/** PUT /secciones/:id — renombrar / reordenar / activar-desactivar */
const updateSeccion = async (req, res) => {
    const id = parseInt(req.params.id, 10);
    try {
        const current = await pool.query('SELECT * FROM secciones_menu WHERE id = $1', [id]);
        if (current.rows.length === 0) return res.status(404).json({ error: 'Sección no encontrada' });
        const actual = current.rows[0];

        const norm = normalizarSeccion({
            nombre: req.body.nombre !== undefined ? req.body.nombre : actual.nombre,
            slug: req.body.slug !== undefined ? req.body.slug : actual.slug,
            orden: req.body.orden !== undefined ? req.body.orden : actual.orden,
            activo: req.body.activo !== undefined ? req.body.activo : actual.activo,
        });
        if (!norm.ok) return res.status(400).json({ error: norm.error });
        const { slug, nombre, orden, activo } = norm.value;

        // Si cambia el slug, verificar unicidad
        if (slug.toLowerCase() !== actual.slug.toLowerCase()) {
            const dup = await pool.query('SELECT id FROM secciones_menu WHERE LOWER(slug) = LOWER($1) AND id != $2', [slug, id]);
            if (dup.rows.length > 0) {
                return res.status(409).json({ error: `El identificador "${slug}" ya está en uso por otra sección` });
            }
        }

        const client = await pool.connect();
        let updated;
        try {
            await client.query('BEGIN');
            const result = await client.query(
                `UPDATE secciones_menu
                 SET slug = $1, nombre = $2, orden = $3, activo = $4, updated_at = CURRENT_TIMESTAMP
                 WHERE id = $5
                 RETURNING *`,
                [slug, nombre, orden, activo, id]
            );
            updated = result.rows[0];

            // Reasignar las páginas del CMS que apuntaban al slug anterior (misma transacción).
            if (slug.toLowerCase() !== actual.slug.toLowerCase()) {
                await client.query('UPDATE paginas SET seccion = $1 WHERE LOWER(seccion) = LOWER($2)', [slug, actual.slug]);
            }
            await client.query('COMMIT');
        } catch (e) {
            await client.query('ROLLBACK');
            throw e;
        } finally {
            client.release();
        }

        res.json(updated);
    } catch (error) {
        console.error('[secciones.updateSeccion]', error);
        res.status(500).json({ error: 'Error al actualizar la sección' });
    }
};

/** DELETE /secciones/:id — elimina (sus items caen por ON DELETE CASCADE). */
const deleteSeccion = async (req, res) => {
    const id = parseInt(req.params.id, 10);
    try {
        const current = await pool.query('SELECT * FROM secciones_menu WHERE id = $1', [id]);
        if (current.rows.length === 0) return res.status(404).json({ error: 'Sección no encontrada' });
        const slug = current.rows[0].slug;

        // Las secciones base no se eliminan (solo desactivar), para no perder la estructura.
        if (SECCIONES_BASE.includes(slug.toLowerCase())) {
            return res.status(409).json({ error: 'Las secciones base del sistema no se pueden eliminar; puedes renombrarlas o desactivarlas.' });
        }

        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            // Reasignar páginas huérfanas a 'general' antes de borrar (atómico).
            await client.query('UPDATE paginas SET seccion = $1 WHERE LOWER(seccion) = LOWER($2)', ['general', slug]);
            await client.query('DELETE FROM secciones_menu WHERE id = $1', [id]);
            await client.query('COMMIT');
        } catch (e) {
            await client.query('ROLLBACK');
            throw e;
        } finally {
            client.release();
        }

        res.json({ message: 'Sección eliminada correctamente' });
    } catch (error) {
        console.error('[secciones.deleteSeccion]', error);
        res.status(500).json({ error: 'Error al eliminar la sección' });
    }
};

/** PUT /secciones/orden — reordenar secciones: body { orden: [{id, orden}] } */
const reorderSecciones = async (req, res) => {
    const norm = normalizarOrden(req.body && req.body.orden);
    if (!norm.ok) return res.status(400).json({ error: norm.error });
    try {
        for (const { id, orden } of norm.value) {
            await pool.query('UPDATE secciones_menu SET orden = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [orden, id]);
        }
        res.json({ message: 'Orden actualizado' });
    } catch (error) {
        console.error('[secciones.reorderSecciones]', error);
        res.status(500).json({ error: 'Error al reordenar las secciones' });
    }
};

/* ============================================================
   ITEMS DEL MENÚ
   ============================================================ */

/** POST /secciones/:id/items — crear item en una sección */
const createItem = async (req, res) => {
    const seccionId = parseInt(req.params.id, 10);
    const norm = normalizarItem(req.body);
    if (!norm.ok) return res.status(400).json({ error: norm.error });
    const { titulo, url, orden, activo } = norm.value;

    try {
        const sec = await pool.query('SELECT id FROM secciones_menu WHERE id = $1', [seccionId]);
        if (sec.rows.length === 0) return res.status(404).json({ error: 'Sección no encontrada' });

        // Si no se especifica orden, el nuevo enlace va al final de la sección.
        let finalOrden = orden;
        if (!req.body || req.body.orden === undefined) {
            const maxRes = await pool.query(
                'SELECT COALESCE(MAX(orden), -1) + 1 AS next FROM menu_items WHERE seccion_id = $1',
                [seccionId]
            );
            finalOrden = parseInt(maxRes.rows[0].next, 10) || 0;
        }

        const result = await pool.query(
            'INSERT INTO menu_items (seccion_id, titulo, url, orden, activo) VALUES ($1, $2, $3, $4, $5) RETURNING *',
            [seccionId, titulo, url, finalOrden, activo]
        );
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('[secciones.createItem]', error);
        res.status(500).json({ error: 'Error al crear el enlace del menú' });
    }
};

/** PUT /secciones/items/:itemId — editar item */
const updateItem = async (req, res) => {
    const itemId = parseInt(req.params.itemId, 10);
    try {
        const current = await pool.query('SELECT * FROM menu_items WHERE id = $1', [itemId]);
        if (current.rows.length === 0) return res.status(404).json({ error: 'Enlace no encontrado' });
        const actual = current.rows[0];

        const norm = normalizarItem({
            titulo: req.body.titulo !== undefined ? req.body.titulo : actual.titulo,
            url: req.body.url !== undefined ? req.body.url : actual.url,
            orden: req.body.orden !== undefined ? req.body.orden : actual.orden,
            activo: req.body.activo !== undefined ? req.body.activo : actual.activo,
        });
        if (!norm.ok) return res.status(400).json({ error: norm.error });
        const { titulo, url, orden, activo } = norm.value;

        const result = await pool.query(
            'UPDATE menu_items SET titulo = $1, url = $2, orden = $3, activo = $4 WHERE id = $5 RETURNING *',
            [titulo, url, orden, activo, itemId]
        );
        res.json(result.rows[0]);
    } catch (error) {
        console.error('[secciones.updateItem]', error);
        res.status(500).json({ error: 'Error al actualizar el enlace' });
    }
};

/** DELETE /secciones/items/:itemId */
const deleteItem = async (req, res) => {
    const itemId = parseInt(req.params.itemId, 10);
    try {
        const result = await pool.query('DELETE FROM menu_items WHERE id = $1 RETURNING id', [itemId]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'Enlace no encontrado' });
        res.json({ message: 'Enlace eliminado correctamente' });
    } catch (error) {
        console.error('[secciones.deleteItem]', error);
        res.status(500).json({ error: 'Error al eliminar el enlace' });
    }
};

/** PUT /secciones/items/orden — reordenar items: body { orden: [{id, orden}] } */
const reorderItems = async (req, res) => {
    const norm = normalizarOrden(req.body && req.body.orden);
    if (!norm.ok) return res.status(400).json({ error: norm.error });
    try {
        for (const { id, orden } of norm.value) {
            await pool.query('UPDATE menu_items SET orden = $1 WHERE id = $2', [orden, id]);
        }
        res.json({ message: 'Orden actualizado' });
    } catch (error) {
        console.error('[secciones.reorderItems]', error);
        res.status(500).json({ error: 'Error al reordenar los enlaces' });
    }
};

module.exports = {
    getMenu,
    getAllAdmin,
    createSeccion,
    updateSeccion,
    deleteSeccion,
    reorderSecciones,
    createItem,
    updateItem,
    deleteItem,
    reorderItems,
};
