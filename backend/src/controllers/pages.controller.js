const pool = require('../db/pool');
const path = require('path');
const fs = require('fs');
const { validateBloques, contieneTipoBloque } = require('../utils/bloques');
const { puedeGestionarPagina, filtrarPaginasPermitidas } = require('../utils/permisos');

// Parsea y valida el campo 'bloques' (acepta JSON string o array).
function parseBloques(raw) {
    let val = raw;
    if (typeof raw === 'string') {
        try { val = JSON.parse(raw); } catch { return { ok: false, bloques: [], errors: ['bloques no es JSON válido'] }; }
    }
    return validateBloques(val);
}

/**
 * Función auxiliar para normalizar y generar slugs limpios
 */
function slugify(text) {
    return text
        .toString()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '') // Eliminar acentos
        .replace(/[^a-z0-9\s-]/g, '')     // Eliminar caracteres especiales
        .trim()
        .replace(/\s+/g, '-')             // Espacios a guiones
        .replace(/-+/g, '-');             // Evitar guiones consecutivos
}

/**
 * Obtener páginas públicas (solo publicadas)
 */
const getAllPublic = async (req, res) => {
    const { seccion, destacado } = req.query;
    try {
        let query = 'SELECT id, slug, titulo, subtitulo, seccion, imagen_portada, destacado, orden, visitas, created_at, updated_at FROM paginas WHERE publicado = TRUE';
        const params = [];

        if (seccion) {
            params.push(seccion);
            query += ` AND seccion = $${params.length}`;
        }

        if (destacado !== undefined) {
            params.push(destacado === 'true');
            query += ` AND destacado = $${params.length}`;
        }

        query += ' ORDER BY orden ASC, created_at DESC';

        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (error) {
        console.error('Error al obtener páginas públicas:', error);
        res.status(500).json({ error: 'Error al obtener las páginas' });
    }
};

/**
 * Obtener una página por su slug (incrementa visitas)
 */
const getBySlug = async (req, res) => {
    const { slug } = req.params;
    try {
        const result = await pool.query(
            `SELECT p.*, u.nombre as autor_nombre 
             FROM paginas p 
             LEFT JOIN usuarios u ON p.autor_id = u.id 
             WHERE LOWER(p.slug) = LOWER($1)`,
            [slug]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Página no encontrada' });
        }

        const page = result.rows[0];

        // Los borradores solo se ven con una sesión VÁLIDA y permiso de 'paginas' (o superusuario).
        if (!page.publicado) {
            const secciones = (req.user && req.user.permisos && req.user.permisos.secciones) || [];
            const puede = !!req.user && (req.user.rol === 'superuser' || secciones.includes('*') || secciones.includes('paginas'));
            if (!puede) {
                return res.status(403).json({ error: 'Esta página aún no ha sido publicada' });
            }
        }

        // Incrementar visitas en segundo plano
        pool.query('UPDATE paginas SET visitas = visitas + 1 WHERE id = $1', [page.id]).catch(() => {});

        res.json(page);
    } catch (error) {
        console.error('Error al obtener página por slug:', error);
        res.status(500).json({ error: 'Error al cargar la página solicitada' });
    }
};

/**
 * Listado administrativo de todas las páginas (incluye borradores)
 */
const getAllAdmin = async (req, res) => {
    try {
        let query = `
            SELECT p.*, u.nombre as autor_nombre 
            FROM paginas p 
            LEFT JOIN usuarios u ON p.autor_id = u.id 
            ORDER BY p.seccion ASC, p.orden ASC, p.updated_at DESC
        `;
        const result = await pool.query(query);
        res.json(filtrarPaginasPermitidas(req.user, result.rows));
    } catch (error) {
        console.error('Error en getAllAdmin páginas:', error);
        res.status(500).json({ error: 'Error al obtener lista administrativa de páginas' });
    }
};

function formatBytes(bytes) {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Crear nueva página o artículo
 */
const createPage = async (req, res) => {
    const { titulo, subtitulo, seccion, contenido, slug, publicado, destacado, orden, adjuntos, bloques } = req.body;

    const parsedBloques = parseBloques(bloques);
    if (!parsedBloques.ok) {
        return res.status(400).json({ error: 'Bloques inválidos: ' + parsedBloques.errors.join(' ') });
    }
    const esSuper = req.user && req.user.rol === 'superuser';
    if (!esSuper && contieneTipoBloque(parsedBloques.bloques, 'html')) {
        return res.status(403).json({ error: 'El bloque HTML solo está disponible para superusuario.' });
    }

    if (!titulo || !seccion || (!contenido && parsedBloques.bloques.length === 0)) {
        return res.status(400).json({ error: 'Título, sección y contenido (o al menos un bloque) son obligatorios' });
    }

    // Generar o sanitizar slug
    let finalSlug = slugify(slug || titulo);
    if (!finalSlug) finalSlug = 'pagina-' + Date.now();

    try {
        // Verificar unicidad del slug
        const exists = await pool.query('SELECT id FROM paginas WHERE LOWER(slug) = LOWER($1)', [finalSlug]);
        if (exists.rows.length > 0) {
            finalSlug = `${finalSlug}-${Date.now().toString().slice(-4)}`;
        }

        const coverFile = req.file || (req.files && req.files.imagen_portada && req.files.imagen_portada[0]);
        let imagen_portada = null;
        if (coverFile) {
            imagen_portada = `/uploads/pages/${coverFile.filename}`;
        } else if (req.body.imagen_portada) {
            imagen_portada = req.body.imagen_portada;
        }

        let parsedAdjuntos = [];
        if (adjuntos) {
            try {
                parsedAdjuntos = typeof adjuntos === 'string' ? JSON.parse(adjuntos) : adjuntos;
            } catch (e) {
                parsedAdjuntos = [];
            }
        }
        if (req.files && Array.isArray(req.files.adjuntos)) {
            const uploadedAdjuntos = req.files.adjuntos.map(f => ({
                nombre: f.originalname,
                url: `/uploads/pages/${f.filename}`,
                peso: formatBytes(f.size)
            }));
            parsedAdjuntos = [...parsedAdjuntos, ...uploadedAdjuntos];
        }

        const isPublicado = publicado !== undefined ? (publicado === 'true' || publicado === true) : true;
        const isDestacado = destacado !== undefined ? (destacado === 'true' || destacado === true) : false;
        const pageOrden = orden !== undefined ? parseInt(orden, 10) : 0;
        const autorId = req.user ? req.user.id : null;

        if (!puedeGestionarPagina(req.user, finalSlug)) {
            return res.status(403).json({ error: 'No tienes permiso para crear/editar esta página.' });
        }

        const result = await pool.query(
            `INSERT INTO paginas (slug, titulo, subtitulo, seccion, contenido, imagen_portada, adjuntos, bloques, publicado, destacado, orden, autor_id)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
             RETURNING *`,
            [finalSlug, titulo.trim(), subtitulo ? subtitulo.trim() : null, seccion.toLowerCase(), contenido || '', imagen_portada, JSON.stringify(parsedAdjuntos), JSON.stringify(parsedBloques.bloques), isPublicado, isDestacado, pageOrden, autorId]
        );

        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Error al crear página:', error);
        res.status(500).json({ error: 'Error al registrar la página' });
    }
};

/**
 * Actualizar página existente
 */
const updatePage = async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const { titulo, subtitulo, seccion, contenido, slug, publicado, destacado, orden, adjuntos, bloques } = req.body;

    try {
        const current = await pool.query('SELECT * FROM paginas WHERE id = $1', [id]);
        if (current.rows.length === 0) {
            return res.status(404).json({ error: 'Página no encontrada' });
        }

        const page = current.rows[0];

        if (!puedeGestionarPagina(req.user, page.slug)) {
            return res.status(403).json({ error: 'No tienes permiso para editar esta página.' });
        }

        // Validar slug si se intenta cambiar
        let finalSlug = page.slug;
        if (slug && slugify(slug) !== page.slug) {
            finalSlug = slugify(slug);
            const slugCheck = await pool.query('SELECT id FROM paginas WHERE LOWER(slug) = LOWER($1) AND id != $2', [finalSlug, id]);
            if (slugCheck.rows.length > 0) {
                return res.status(400).json({ error: `La URL amigable (slug) "${finalSlug}" ya está en uso por otra página.` });
            }
        }

        const coverFile = req.file || (req.files && req.files.imagen_portada && req.files.imagen_portada[0]);
        let imagen_portada = page.imagen_portada;
        if (coverFile) {
            imagen_portada = `/uploads/pages/${coverFile.filename}`;
        } else if (req.body.imagen_portada !== undefined) {
            imagen_portada = req.body.imagen_portada;
        }

        let parsedAdjuntos = Array.isArray(page.adjuntos) ? page.adjuntos : [];
        if (adjuntos !== undefined) {
            try {
                parsedAdjuntos = typeof adjuntos === 'string' ? JSON.parse(adjuntos) : adjuntos;
            } catch (e) {
                parsedAdjuntos = Array.isArray(page.adjuntos) ? page.adjuntos : [];
            }
        }
        if (req.files && Array.isArray(req.files.adjuntos)) {
            const uploadedAdjuntos = req.files.adjuntos.map(f => ({
                nombre: f.originalname,
                url: `/uploads/pages/${f.filename}`,
                peso: formatBytes(f.size)
            }));
            parsedAdjuntos = [...parsedAdjuntos, ...uploadedAdjuntos];
        }

        let newBloques = Array.isArray(page.bloques) ? page.bloques : [];
        if (bloques !== undefined) {
            const parsed = parseBloques(bloques);
            if (!parsed.ok) {
                return res.status(400).json({ error: 'Bloques inválidos: ' + parsed.errors.join(' ') });
            }
            newBloques = parsed.bloques;
        }
        const esSuper = req.user && req.user.rol === 'superuser';
        if (!esSuper && contieneTipoBloque(newBloques, 'html')) {
            return res.status(403).json({ error: 'El bloque HTML solo está disponible para superusuario.' });
        }

        const newTitulo = titulo !== undefined ? titulo.trim() : page.titulo;
        const newSubtitulo = subtitulo !== undefined ? (subtitulo ? subtitulo.trim() : null) : page.subtitulo;
        const newSeccion = seccion !== undefined ? seccion.toLowerCase() : page.seccion;
        const newContenido = contenido !== undefined ? contenido : page.contenido;
        const isPublicado = publicado !== undefined ? (publicado === 'true' || publicado === true) : page.publicado;
        const isDestacado = destacado !== undefined ? (destacado === 'true' || destacado === true) : page.destacado;
        const newOrden = orden !== undefined ? parseInt(orden, 10) : page.orden;

        const result = await pool.query(
            `UPDATE paginas 
             SET slug = $1, titulo = $2, subtitulo = $3, seccion = $4, contenido = $5, 
                 imagen_portada = $6, adjuntos = $7, bloques = $8, publicado = $9, destacado = $10, orden = $11, updated_at = CURRENT_TIMESTAMP
             WHERE id = $12
             RETURNING *`,
            [finalSlug, newTitulo, newSubtitulo, newSeccion, newContenido, imagen_portada, JSON.stringify(parsedAdjuntos), JSON.stringify(newBloques), isPublicado, isDestacado, newOrden, id]
        );

        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error al actualizar página:', error);
        res.status(500).json({ error: 'Error al actualizar la página' });
    }
};

/**
 * Conmutar estado de publicación (Borrador <-> Publicado)
 */
const toggleStatus = async (req, res) => {
    const id = parseInt(req.params.id, 10);
    try {
        const cur = await pool.query('SELECT slug FROM paginas WHERE id = $1', [id]);
        if (cur.rows.length === 0) {
            return res.status(404).json({ error: 'Página no encontrada' });
        }
        if (!puedeGestionarPagina(req.user, cur.rows[0].slug)) {
            return res.status(403).json({ error: 'No tienes permiso para cambiar esta página.' });
        }
        const result = await pool.query(
            'UPDATE paginas SET publicado = NOT publicado, updated_at = CURRENT_TIMESTAMP WHERE id = $1 RETURNING id, slug, titulo, publicado',
            [id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Página no encontrada' });
        }
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error al cambiar estado de página:', error);
        res.status(500).json({ error: 'Error al cambiar estado' });
    }
};

/**
 * Eliminar una página
 */
const deletePage = async (req, res) => {
    const id = parseInt(req.params.id, 10);
    try {
        const current = await pool.query('SELECT slug, imagen_portada FROM paginas WHERE id = $1', [id]);
        if (current.rows.length === 0) {
            return res.status(404).json({ error: 'Página no encontrada' });
        }
        if (!puedeGestionarPagina(req.user, current.rows[0].slug)) {
            return res.status(403).json({ error: 'No tienes permiso para eliminar esta página.' });
        }

        // Si es una de las páginas reservadas del sistema, proteger contra borrado accidental
        const RESERVED_SLUGS = ['calidad', 'historia', 'plataforma', 'seguridad-paciente', 'mapa-procesos', 'protocolos', 'biomedica', 'talento-humano', 'juridica', 'financiera', 'gpc'];
        if (RESERVED_SLUGS.includes(current.rows[0].slug.toLowerCase())) {
            return res.status(400).json({ error: 'Esta es una página estructural del hospital y no puede ser eliminada. Puedes editar su contenido o despublicarla.' });
        }

        await pool.query('DELETE FROM paginas WHERE id = $1', [id]);
        res.json({ message: 'Página eliminada exitosamente' });
    } catch (error) {
        console.error('Error al eliminar página:', error);
        res.status(500).json({ error: 'Error al eliminar la página' });
    }
};

module.exports = {
    getAllPublic,
    getBySlug,
    getAllAdmin,
    createPage,
    updatePage,
    toggleStatus,
    deletePage
};

