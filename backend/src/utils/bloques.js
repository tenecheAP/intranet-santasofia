'use strict';

/**
 * Utilidades para el editor de páginas por bloques.
 * - sanitizeHtml: limpia HTML de elementos peligrosos (XSS).
 * - validateBloques: valida, normaliza y sanea una lista de bloques.
 *
 * Un bloque es: { id, tipo, datos }
 */

const MAX_BLOCOS = 300;         // por página
const MAX_PROFUNDIDAD = 2;      // anidamiento (columnas dentro de columnas)
const MAX_TEXTO = 20000;        // por campo de texto largo

const TIPOS_VALIDOS = new Set([
    'encabezado', 'texto', 'lista', 'enlace', 'aviso', 'imagen', 'divisor',
    'tabla', 'galeria', 'slider', 'acordeon', 'columnas', 'seccion', 'video', 'cita', 'html'
]);

const TIPOS_AVISO = new Set(['info', 'exito', 'alerta']);
const ANCHOS_IMAGEN = new Set(['', '25', '50', '75', '100']);

/* ------------------------------------------------------------------ */
/* HTML                                                                 */
/* ------------------------------------------------------------------ */

function sanitizeHtml(input) {
    if (typeof input !== 'string') return '';
    let s = input;
    // 1. Bloque completo <script>/<style>/<iframe>/<object>/<embed>
    s = s.replace(/<\s*(script|style|iframe|object|embed|form)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '');
    // 2. Etiquetas sueltas de esos tipos (apertura/cierre sin par)
    s = s.replace(/<\s*\/?\s*(script|style|iframe|object|embed|form)[^>]*>/gi, '');
    // 3. Manejadores de evento on*
    s = s.replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
    // 4. URLs javascript: en href/src
    s = s.replace(/(href|src)\s*=\s*("|')\s*javascript:[^"']*("|')/gi, '$1=$2#$3');
    return s.slice(0, MAX_TEXTO);
}

/* ------------------------------------------------------------------ */
/* Helpers de normalización                                             */
/* ------------------------------------------------------------------ */

function str(v) {
    if (v === null || v === undefined) return '';
    return String(v).slice(0, MAX_TEXTO);
}

function strTrim(v) {
    return str(v).trim();
}

// Solo permite URLs http(s), rutas internas (/...), ancla (#) o mailto.
// Rechaza javascript:, data: (salvo imágenes), etc.
function url(v) {
    const s = strTrim(v);
    if (!s) return '';
    if (/^(https?:|\/|#|mailto:)/i.test(s)) return s;
    if (/^data:image\//i.test(s)) return s;
    return '';
}

function bool(v) {
    return v === true || v === 'true' || v === 1 || v === '1';
}

function entero(v, min, max, def) {
    const n = parseInt(v, 10);
    if (Number.isNaN(n)) return def;
    return Math.min(max, Math.max(min, n));
}

function genId() {
    return 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

/* ------------------------------------------------------------------ */
/* Normalizadores por tipo                                              */
/* ------------------------------------------------------------------ */

function nEncabezado(d) {
    return { nivel: entero(d.nivel, 1, 3, 2), texto: strTrim(d.texto) };
}
function nTexto(d) {
    return { html: sanitizeHtml(d.html) };
}
function nLista(d) {
    const items = Array.isArray(d.items) ? d.items.map(strTrim).filter(Boolean).slice(0, 50) : [];
    return { estilo: d.estilo === 'ol' ? 'ol' : 'ul', items };
}
function nEnlace(d) {
    return { texto: strTrim(d.texto), url: url(d.url), nuevo: bool(d.nuevo) };
}
function nAviso(d) {
    return {
        tipo: TIPOS_AVISO.has(d.tipo) ? d.tipo : 'info',
        titulo: strTrim(d.titulo),
        html: sanitizeHtml(d.html)
    };
}
function nImagen(d) {
    return {
        url: url(d.url),
        alt: strTrim(d.alt),
        pie: strTrim(d.pie),
        ancho: ANCHOS_IMAGEN.has(String(d.ancho)) ? String(d.ancho) : ''
    };
}
function nDivisor() {
    return {};
}
function nTabla(d) {
    const columnas = Array.isArray(d.columnas) ? d.columnas.map(strTrim).slice(0, 12) : [];
    let filas = Array.isArray(d.filas) ? d.filas : [];
    filas = filas.slice(0, 200).map(f => (Array.isArray(f) ? f.map(strTrim) : []));
    return { columnas, filas };
}
function nGaleria(d) {
    const imgs = Array.isArray(d.imagenes) ? d.imagenes : [];
    return {
        columnas: entero(d.columnas, 1, 4, 3),
        imagenes: imgs.slice(0, 60).map(i => ({ url: url(i.url), alt: strTrim(i.alt), pie: strTrim(i.pie) }))
    };
}
function nSlider(d) {
    const slides = Array.isArray(d.slides) ? d.slides : [];
    return {
        autoplay: bool(d.autoplay),
        slides: slides.slice(0, 20).map(s => ({
            url: url(s.url), titulo: strTrim(s.titulo), texto: strTrim(s.texto), enlace: url(s.enlace)
        }))
    };
}
function nAcordeon(d) {
    const items = Array.isArray(d.items) ? d.items : [];
    return { items: items.slice(0, 40).map(i => ({ titulo: strTrim(i.titulo), html: sanitizeHtml(i.html) })) };
}
function nVideo(d) {
    return { url: url(d.url) };
}
function nCita(d) {
    return { html: sanitizeHtml(d.html), autor: strTrim(d.autor) };
}
function nHtml(d) {
    return { codigo: sanitizeHtml(d.codigo) };
}

function nColumnas(d, profundidad) {
    const n = entero(d.n, 2, 3, 2);
    const colsIn = Array.isArray(d.columnas) ? d.columnas : [];
    const columnas = [];
    for (let i = 0; i < n; i++) {
        const col = Array.isArray(colsIn[i]) ? colsIn[i] : [];
        columnas.push(validateBloques(col, profundidad + 1).bloques);
    }
    return { n, columnas };
}

// Sección con sub-bloques (subsecciones). El usuario anida contenido dentro.
function nSeccion(d, profundidad) {
    const sub = validateBloques(Array.isArray(d.bloques) ? d.bloques : [], profundidad + 1).bloques;
    return {
        titulo: strTrim(d.titulo),
        nivel: entero(d.nivel, 2, 3, 2),
        abierto: d.abierto === undefined ? true : bool(d.abierto),
        bloques: sub
    };
}

const NORMALIZADORES = {
    encabezado: nEncabezado, texto: nTexto, lista: nLista, enlace: nEnlace,
    aviso: nAviso, imagen: nImagen, divisor: nDivisor, tabla: nTabla,
    galeria: nGaleria, slider: nSlider, acordeon: nAcordeon, video: nVideo,
    cita: nCita, html: nHtml
};

/* ------------------------------------------------------------------ */
/* Validación principal                                                 */
/* ------------------------------------------------------------------ */

/**
 * Valida y normaliza una lista de bloques.
 * @returns {{ ok: boolean, bloques: Array, errors: string[] }}
 */
function validateBloques(raw, profundidad = 0) {
    const errors = [];
    if (raw === undefined || raw === null) return { ok: true, bloques: [], errors };
    if (!Array.isArray(raw)) return { ok: false, bloques: [], errors: ['Los bloques deben ser una lista.'] };
    if (profundidad > MAX_PROFUNDIDAD) return { ok: false, bloques: [], errors: ['Demasiado anidamiento de bloques.'] };

    const max = profundidad === 0 ? MAX_BLOCOS : 40;
    if (raw.length > max) errors.push(`Demasiados bloques (máx ${max}).`);

    const out = [];
    raw.slice(0, max).forEach((b, i) => {
        if (!b || typeof b !== 'object') { errors.push(`Bloque ${i} inválido.`); return; }
        const tipo = strTrim(b.tipo);
        if (!TIPOS_VALIDOS.has(tipo)) { errors.push(`Bloque ${i}: tipo "${tipo}" no permitido.`); return; }
        const datos = (b.datos && typeof b.datos === 'object') ? b.datos : {};
        let norm;
        try {
            if (tipo === 'columnas') norm = nColumnas(datos, profundidad);
            else if (tipo === 'seccion') norm = nSeccion(datos, profundidad);
            else norm = NORMALIZADORES[tipo](datos);
        } catch (e) {
            errors.push(`Bloque ${i} (${tipo}): ${e.message}`);
            return;
        }
        const id = (typeof b.id === 'string' && b.id.trim()) ? b.id.trim().slice(0, 40) : genId();
        out.push({ id, tipo, datos: norm });
    });

    return { ok: errors.length === 0, bloques: out, errors };
}

/**
 * Detecta si una lista de bloques contiene (recursivamente) algún bloque del tipo dado.
 */
function contieneTipoBloque(bloques, tipo) {
    if (!Array.isArray(bloques)) return false;
    for (const b of bloques) {
        if (!b || typeof b !== 'object') continue;
        if (b.tipo === tipo) return true;
        if (b.tipo === 'columnas' && b.datos && Array.isArray(b.datos.columnas)) {
            for (const col of b.datos.columnas) {
                if (contieneTipoBloque(col, tipo)) return true;
            }
        }
        if (b.tipo === 'seccion' && b.datos && Array.isArray(b.datos.bloques)) {
            if (contieneTipoBloque(b.datos.bloques, tipo)) return true;
        }
    }
    return false;
}

module.exports = {
    validateBloques,
    sanitizeHtml,
    contieneTipoBloque,
    TIPOS_VALIDOS,
    MAX_BLOCOS,
    MAX_PROFUNDIDAD
};
