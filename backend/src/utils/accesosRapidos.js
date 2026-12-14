'use strict';

/**
 * Accesos rápidos (favoritos) del usuario.
 *
 * Un acceso rápido es un enlace que el usuario fija en su Inicio. Se guarda
 * como JSONB en la tabla `usuarios` (columna `accesos_rapidos`).
 *
 * Forma de cada elemento: { titulo: string, url: string, icono?: string }
 *  - url admite SOLO rutas internas (empiezan con '/') o enlaces http(s).
 *    Se rechazan esquemas peligrosos (javascript:, data:, etc.).
 */

const MAX_ACCESOS = 20;
const MAX_TITULO = 80;
const MAX_URL = 500;
const MAX_ICONO = 8;

/** ¿La URL es un destino permitido (ruta interna o http/https)? */
function esUrlValida(url) {
    if (typeof url !== 'string') return false;
    const u = url.trim();
    if (!u) return false;
    if (u.startsWith('/')) return true;                 // ruta interna del SPA
    if (/^https?:\/\//i.test(u)) return true;           // enlace externo http(s)
    return false;                                        // javascript:, data:, mailto:, etc.
}

/**
 * Normaliza y sanea una lista de accesos rápidos.
 * - Ignora elementos inválidos (sin título, con URL no permitida o duplicados).
 * - Recorta longitudes y limita el total a MAX_ACCESOS.
 * Siempre devuelve un arreglo (posiblemente vacío); nunca lanza.
 */
function sanitizeAccesosRapidos(raw) {
    if (!Array.isArray(raw)) return [];

    const vistos = new Set();
    const salida = [];

    for (const item of raw) {
        if (!item || typeof item !== 'object') continue;

        const titulo = typeof item.titulo === 'string' ? item.titulo.trim().slice(0, MAX_TITULO) : '';
        const url = typeof item.url === 'string' ? item.url.trim().slice(0, MAX_URL) : '';

        if (!titulo || !esUrlValida(url)) continue;
        if (vistos.has(url)) continue;
        vistos.add(url);

        const icono = typeof item.icono === 'string' ? item.icono.trim().slice(0, MAX_ICONO) : '';
        const limpio = { titulo, url };
        if (icono) limpio.icono = icono;

        salida.push(limpio);
        if (salida.length >= MAX_ACCESOS) break;
    }

    return salida;
}

module.exports = { sanitizeAccesosRapidos, esUrlValida, MAX_ACCESOS };
