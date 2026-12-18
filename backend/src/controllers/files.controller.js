const path = require('path');
const fs = require('fs');
const fsp = fs.promises;
const pool = require('../db/pool');

// Raíz de la persistencia (todo el gestor queda encerrado aquí).
const UPLOADS_ROOT = path.resolve(path.join(__dirname, '..', '..', 'uploads'));

// Extensiones permitidas / prohibidas (prohibidas evitan archivos activos al servirse estáticos).
const EXT_PERMITIDAS = new Set([
    'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'odt', 'ods', 'odp',
    'jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'tif', 'tiff',
    'mp4', 'mp3', 'wav', 'ogg', 'zip', 'rar', '7z', 'txt', 'csv', 'dwg', 'kmz', 'kml'
]);
const EXT_PROHIBIDAS = new Set([
    'php', 'php3', 'php4', 'php5', 'phtml', 'phar', 'js', 'mjs', 'cjs',
    'html', 'htm', 'xhtml', 'svg', 'exe', 'sh', 'bat', 'cmd', 'com', 'jsp',
    'asp', 'aspx', 'cgi', 'pl', 'py', 'rb', 'jar', 'htaccess'
]);

/**
 * Normaliza una ruta relativa: sin barras iniciales, sin segmentos vacíos ni "..".
 * Lanza error si intenta salir del área permitida.
 */
function normalizarRel(ruta) {
    if (!ruta || typeof ruta !== 'string') return '';
    const partes = [];
    for (const seg of ruta.replace(/\\/g, '/').split('/')) {
        if (seg === '' || seg === '.') continue;
        if (seg === '..') throw new Error('Ruta no permitida');
        partes.push(seg);
    }
    return partes.join('/');
}

/**
 * Resuelve una ruta relativa a absoluta, garantizando que quede dentro de UPLOADS_ROOT.
 */
function safeResolvePath(ruta) {
    const rel = normalizarRel(ruta);
    const abs = path.resolve(UPLOADS_ROOT, rel);
    if (abs !== UPLOADS_ROOT && !abs.startsWith(UPLOADS_ROOT + path.sep)) {
        throw new Error('Ruta fuera del área permitida');
    }
    return { rel, abs };
}

/**
 * Limpia un nombre de archivo/carpeta (sin rutas, sin caracteres peligrosos).
 */
function sanearNombre(nombre) {
    const base = path.basename(String(nombre || '').replace(/\\/g, '/'));
    const limpio = base.replace(/[^\w.\-()\sáéíóúÁÉÍÓÚñÑ%#]/g, '_').trim();
    return limpio.slice(0, 200);
}

/**
 * Verifica que la extensión sea permitida.
 */
function extensionPermitida(nombre) {
    const ext = path.extname(nombre).slice(1).toLowerCase();
    if (!ext) return false;
    if (EXT_PROHIBIDAS.has(ext)) return false;
    return EXT_PERMITIDAS.has(ext);
}

// Formas en que un archivo de la persistencia puede estar referenciado en la BD.
function formasPublicas(rel) {
    const formas = ['/uploads/' + rel];
    if (rel.startsWith('sliders/')) formas.push('/sliders/' + rel.slice('sliders/'.length));
    return formas;
}

// Columnas de la BD que pueden contener rutas de archivos (se actualizan al renombrar).
const REF_TEXTO = [
    ['paginas', 'contenido'], ['paginas', 'imagen_portada'],
    ['noticias', 'contenido'], ['noticias', 'imagen_url'],
    ['anuncios', 'imagen_url'], ['anuncios', 'contenido'], ['anuncios', 'link'],
    ['documentos', 'url'],
    ['mapa_procesos', 'imagen_url'], ['mapa_procesos', 'pdf_url'],
    ['menu_items', 'url']
];
const REF_JSONB = [
    ['paginas', 'adjuntos'], ['paginas', 'bloques'], ['noticias', 'bloques']
];

async function contarReferencias(rel) {
    const formas = formasPublicas(rel);
    let total = 0;
    const detalle = [];
    for (const [tabla, col] of [...REF_TEXTO, ...REF_JSONB]) {
        for (const forma of formas) {
            try {
                const r = await pool.query(
                    `SELECT count(*)::int AS n FROM ${tabla} WHERE position($1 in ${col}::text) > 0`,
                    [forma]
                );
                if (r.rows[0].n > 0) {
                    total += r.rows[0].n;
                    detalle.push({ tabla, columna: col, forma, n: r.rows[0].n });
                }
            } catch (e) { /* columna inexistente en este esquema: ignorar */ }
        }
    }
    return { total, detalle };
}

async function reemplazarReferencias(relViejo, relNuevo) {
    const viejas = formasPublicas(relViejo);
    const nuevas = formasPublicas(relNuevo);
    let cambios = 0;
    for (const [tabla, col] of REF_TEXTO) {
        for (let i = 0; i < viejas.length; i++) {
            const nv = nuevas[i] || nuevas[0];
            try {
                const r = await pool.query(
                    `UPDATE ${tabla} SET ${col} = replace(${col}::text, $1, $2) WHERE position($1 in ${col}::text) > 0`,
                    [viejas[i], nv]
                );
                cambios += r.rowCount;
            } catch (e) { /* ignorar */ }
        }
    }
    for (const [tabla, col] of REF_JSONB) {
        for (let i = 0; i < viejas.length; i++) {
            const nv = nuevas[i] || nuevas[0];
            try {
                const r = await pool.query(
                    `UPDATE ${tabla} SET ${col} = replace(${col}::text, $1, $2)::jsonb WHERE position($1 in ${col}::text) > 0`,
                    [viejas[i], nv]
                );
                cambios += r.rowCount;
            } catch (e) { /* ignorar */ }
        }
    }
    return cambios;
}

// --------------------------------------------------------------------------
// Endpoints
// --------------------------------------------------------------------------

const listar = async (req, res) => {
    try {
        const { abs, rel } = safeResolvePath(req.query.ruta || '');
        const st = await fsp.stat(abs).catch(() => null);
        if (!st || !st.isDirectory()) return res.status(404).json({ error: 'Carpeta no encontrada' });
        const entradas = await fsp.readdir(abs, { withFileTypes: true });
        const carpetas = [];
        const archivos = [];
        for (const d of entradas) {
            const relHijo = rel ? rel + '/' + d.name : d.name;
            const absHijo = path.join(abs, d.name);
            try {
                const s = await fsp.stat(absHijo);
                if (d.isDirectory()) {
                    carpetas.push({ nombre: d.name, ruta: relHijo, tipo: 'carpeta', modificado: s.mtime.toISOString() });
                } else {
                    archivos.push({
                        nombre: d.name, ruta: relHijo, tipo: 'archivo', tamano: s.size,
                        ext: path.extname(d.name).slice(1).toLowerCase(),
                        modificado: s.mtime.toISOString(),
                        url: '/uploads/' + relHijo
                    });
                }
            } catch (e) { /* archivo ilegible: omitir */ }
        }
        carpetas.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
        archivos.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
        res.json({ ruta: rel, carpetas, archivos });
    } catch (e) {
        res.status(400).json({ error: e.message });
    }
};

const arbol = async (req, res) => {
    try {
        const out = [];
        async function walk(abs, rel, nivel) {
            if (nivel > 5) return;
            const entradas = await fsp.readdir(abs, { withFileTypes: true }).catch(() => []);
            for (const d of entradas) {
                if (!d.isDirectory()) continue;
                const r = rel ? rel + '/' + d.name : d.name;
                out.push({ nombre: d.name, ruta: r, nivel });
                await walk(path.join(abs, d.name), r, nivel + 1);
            }
        }
        await walk(UPLOADS_ROOT, '', 0);
        res.json(out);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
};

const buscar = async (req, res) => {
    try {
        const q = (req.query.q || '').toString().toLowerCase().trim();
        if (!q) return res.json([]);
        const out = [];
        async function walk(abs, rel) {
            if (out.length > 300) return;
            const entradas = await fsp.readdir(abs, { withFileTypes: true }).catch(() => []);
            for (const d of entradas) {
                const r = rel ? rel + '/' + d.name : d.name;
                const a = path.join(abs, d.name);
                if (d.isDirectory()) {
                    await walk(a, r);
                } else if (d.name.toLowerCase().includes(q)) {
                    const s = await fsp.stat(a).catch(() => null);
                    out.push({
                        nombre: d.name, ruta: r, tamano: s ? s.size : 0,
                        ext: path.extname(d.name).slice(1).toLowerCase(),
                        modificado: s ? s.mtime.toISOString() : null,
                        url: '/uploads/' + r
                    });
                }
            }
        }
        await walk(UPLOADS_ROOT, '');
        res.json(out.slice(0, 300));
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
};

const crearCarpeta = async (req, res) => {
    try {
        const ruta = req.body.ruta || '';
        const limpio = sanearNombre(req.body.nombre || '');
        if (!limpio) return res.status(400).json({ error: 'Nombre de carpeta inválido' });
        const { abs, rel } = safeResolvePath(ruta ? ruta + '/' + limpio : limpio);
        if (fs.existsSync(abs)) return res.status(409).json({ error: 'Ya existe una carpeta o archivo con ese nombre' });
        await fsp.mkdir(abs, { recursive: false });
        res.json({ ok: true, ruta: rel });
    } catch (e) {
        res.status(400).json({ error: e.message });
    }
};

const subir = async (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'No se recibió ningún archivo' });
    try {
        const ruta = req.body.ruta || '';
        const nombre = sanearNombre(req.body.nombre || req.file.originalname);
        if (!nombre) {
            await fsp.unlink(req.file.path).catch(() => {});
            return res.status(400).json({ error: 'Nombre de archivo inválido' });
        }
        if (!extensionPermitida(nombre)) {
            await fsp.unlink(req.file.path).catch(() => {});
            return res.status(400).json({ error: 'Tipo de archivo no permitido' });
        }
        const { abs: dirAbs, rel: dirRel } = safeResolvePath(ruta);
        await fsp.mkdir(dirAbs, { recursive: true });
        let destino = path.join(dirAbs, nombre);
        let relFinal = dirRel ? dirRel + '/' + nombre : nombre;
        const ext = path.extname(nombre);
        const base = nombre.slice(0, nombre.length - ext.length);
        let i = 1;
        while (fs.existsSync(destino) && i < 1000) {
            const nn = `${base}-${i}${ext}`;
            destino = path.join(dirAbs, nn);
            relFinal = dirRel ? dirRel + '/' + nn : nn;
            i++;
        }
        await fsp.rename(req.file.path, destino);
        res.json({ ok: true, ruta: relFinal, url: '/uploads/' + relFinal });
    } catch (e) {
        await fsp.unlink(req.file.path).catch(() => {});
        res.status(400).json({ error: e.message });
    }
};

const reemplazar = async (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'No se recibió ningún archivo' });
    try {
        const { abs: destAbs, rel } = safeResolvePath(req.body.ruta || '');
        const st = await fsp.stat(destAbs).catch(() => null);
        if (!st || !st.isFile()) {
            await fsp.unlink(req.file.path).catch(() => {});
            return res.status(404).json({ error: 'El archivo a reemplazar no existe' });
        }
        if (!extensionPermitida(path.basename(rel))) {
            await fsp.unlink(req.file.path).catch(() => {});
            return res.status(400).json({ error: 'Tipo de archivo no permitido' });
        }
        await fsp.copyFile(req.file.path, destAbs);
        await fsp.unlink(req.file.path).catch(() => {});
        res.json({ ok: true, ruta: rel, url: '/uploads/' + rel });
    } catch (e) {
        await fsp.unlink(req.file.path).catch(() => {});
        res.status(400).json({ error: e.message });
    }
};

const renombrar = async (req, res) => {
    try {
        const relViejo = normalizarRel(req.body.ruta || '');
        if (!relViejo) return res.status(400).json({ error: 'Falta la ruta de origen' });
        const { abs: absViejo } = safeResolvePath(relViejo);
        const st = await fsp.stat(absViejo).catch(() => null);
        if (!st) return res.status(404).json({ error: 'El archivo o carpeta no existe' });

        let relDestino;
        if (req.body.nuevoRuta) {
            relDestino = normalizarRel(req.body.nuevoRuta);
        } else {
            const nombre = sanearNombre(req.body.nuevoNombre || '');
            if (!nombre) return res.status(400).json({ error: 'Nombre nuevo inválido' });
            const idx = relViejo.lastIndexOf('/');
            const padre = idx >= 0 ? relViejo.slice(0, idx) : '';
            relDestino = padre ? padre + '/' + nombre : nombre;
        }
        if (!relDestino) return res.status(400).json({ error: 'Destino inválido' });
        if (st.isFile() && !extensionPermitida(path.basename(relDestino))) {
            return res.status(400).json({ error: 'Tipo de archivo no permitido' });
        }
        const { abs: absNuevo, rel: relNuevo } = safeResolvePath(relDestino);
        if (absNuevo === absViejo) return res.json({ ok: true, ruta: relNuevo, url: '/uploads/' + relNuevo, referencias_actualizadas: 0 });
        if (fs.existsSync(absNuevo)) return res.status(409).json({ error: 'Ya existe un archivo o carpeta con ese nombre' });
        await fsp.mkdir(path.dirname(absNuevo), { recursive: true });
        await fsp.rename(absViejo, absNuevo);
        const cambios = await reemplazarReferencias(relViejo, relNuevo);
        res.json({ ok: true, ruta: relNuevo, url: '/uploads/' + relNuevo, referencias_actualizadas: cambios });
    } catch (e) {
        res.status(400).json({ error: e.message });
    }
};

const eliminar = async (req, res) => {
    try {
        const rel = normalizarRel(req.body.ruta || req.query.ruta || '');
        if (!rel) return res.status(400).json({ error: 'Falta la ruta' });
        const { abs } = safeResolvePath(rel);
        if (abs === UPLOADS_ROOT) return res.status(400).json({ error: 'No se puede eliminar la raíz' });
        const st = await fsp.stat(abs).catch(() => null);
        if (!st) return res.status(404).json({ error: 'El archivo o carpeta no existe' });
        const refs = await contarReferencias(rel);
        const forzar = req.body.forzar === true || req.query.forzar === '1';
        if (refs.total > 0 && !forzar) {
            return res.status(409).json({
                error: 'El archivo está referenciado en el contenido de la intranet',
                referencias: refs.detalle, total: refs.total
            });
        }
        if (st.isDirectory()) {
            await fsp.rm(abs, { recursive: true, force: true });
        } else {
            await fsp.unlink(abs);
        }
        res.json({ ok: true, referencias: refs.total });
    } catch (e) {
        res.status(400).json({ error: e.message });
    }
};

const referencias = async (req, res) => {
    try {
        const rel = normalizarRel(req.query.ruta || '');
        if (!rel) return res.status(400).json({ error: 'Falta la ruta' });
        res.json(await contarReferencias(rel));
    } catch (e) {
        res.status(400).json({ error: e.message });
    }
};

module.exports = {
    listar, arbol, buscar, crearCarpeta, subir, reemplazar, renombrar, eliminar, referencias,
    // Exportados para pruebas
    _helpers: { normalizarRel, safeResolvePath, sanearNombre, extensionPermitida, formasPublicas, UPLOADS_ROOT }
};
