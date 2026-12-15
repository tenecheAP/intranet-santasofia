'use strict';

/**
 * Utilidades del menú / secciones de navegación.
 *
 * Una "sección de menú" agrupa enlaces (items). Los items apuntan a una ruta
 * interna del SPA (empiezan con '/') o a una URL externa http(s). Nunca se
 * aceptan esquemas peligrosos (javascript:, data:, etc.).
 */

const MAX_SLUG = 60;
const MAX_NOMBRE = 120;
const MAX_TITULO = 200;
const MAX_URL = 500;

// Secciones base del sistema (no se pueden recrear; su slug es reservado).
const SECCIONES_BASE = ['institucional', 'procesos', 'asistencial', 'administrativo', 'general'];

/** Convierte un texto en slug kebab (sin acentos). */
function slugifySeccion(texto) {
    return String(texto || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9\s-]/g, '')
        .trim()
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .slice(0, MAX_SLUG);
}

/** ¿La URL es un destino permitido (ruta interna o http/https)? */
function esUrlMenuValida(url) {
    if (typeof url !== 'string') return false;
    const u = url.trim();
    if (!u) return false;
    // Rechaza URLs "protocol-relative" (//host) y evasiones con barra invertida:
    // empiezan con '/' pero NO son rutas internas del SPA.
    if (u.startsWith('//') || u.startsWith('/\\')) return false;
    if (u.startsWith('/')) return true;              // ruta interna del SPA
    if (/^https?:\/\//i.test(u)) return true;        // enlace externo http(s)
    return false;                                     // javascript:, data:, mailto:, ...
}

/** Normaliza y valida una sección. Devuelve { ok, value } o { ok:false, error }. */
function normalizarSeccion(raw) {
    const r = raw && typeof raw === 'object' ? raw : {};
    const nombre = typeof r.nombre === 'string' ? r.nombre.trim().slice(0, MAX_NOMBRE) : '';
    if (!nombre) return { ok: false, error: 'El nombre de la sección es obligatorio' };

    const base = (typeof r.slug === 'string' && r.slug.trim()) ? r.slug : nombre;
    const slug = slugifySeccion(base);
    if (!slug) return { ok: false, error: 'No se pudo generar un identificador válido para la sección' };

    const ordenNum = parseInt(r.orden, 10);
    return {
        ok: true,
        value: {
            slug,
            nombre,
            orden: Number.isFinite(ordenNum) ? ordenNum : 0,
            activo: r.activo != null ? !!r.activo : true,
        },
    };
}

/** Normaliza y valida un item de menú. Devuelve { ok, value } o { ok:false, error }. */
function normalizarItem(raw) {
    const r = raw && typeof raw === 'object' ? raw : {};
    const titulo = typeof r.titulo === 'string' ? r.titulo.trim().slice(0, MAX_TITULO) : '';
    const url = typeof r.url === 'string' ? r.url.trim().slice(0, MAX_URL) : '';

    if (!titulo || !url) return { ok: false, error: 'El título y el enlace son obligatorios' };
    if (!esUrlMenuValida(url)) {
        return { ok: false, error: 'El enlace no es válido (usa una ruta interna "/..." o una URL http/https)' };
    }

    const ordenNum = parseInt(r.orden, 10);
    return {
        ok: true,
        value: {
            titulo,
            url,
            orden: Number.isFinite(ordenNum) ? ordenNum : 0,
            activo: r.activo != null ? !!r.activo : true,
        },
    };
}

/** Normaliza una lista [{id, orden}] para reordenar. */
function normalizarOrden(lista) {
    if (!Array.isArray(lista)) return { ok: false, error: 'Se esperaba una lista de {id, orden}' };
    const value = [];
    for (const it of lista) {
        const id = parseInt(it && it.id, 10);
        if (!Number.isFinite(id)) continue;
        const ordenNum = parseInt(it && it.orden, 10);
        value.push({ id, orden: Number.isFinite(ordenNum) ? ordenNum : 0 });
    }
    return { ok: true, value };
}

module.exports = {
    slugifySeccion,
    esUrlMenuValida,
    normalizarSeccion,
    normalizarItem,
    normalizarOrden,
    SECCIONES_BASE,
    MAX_URL,
    MAX_TITULO,
};
