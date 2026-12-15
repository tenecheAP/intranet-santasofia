'use strict';

/**
 * Selección de "Noticias Destacadas" para el Inicio.
 * Combina las MÁS NUEVAS con las MÁS VISITADAS (sin repetir), hasta el límite.
 */

const MAX_LIMITE = 12;
const LIMITE_DEFECTO = 6;

/** Más reciente primero: fecha_publicacion, luego created_at, luego id. */
function porRecencia(a, b) {
    const ta = new Date((a && (a.fecha_publicacion || a.created_at)) || 0).getTime();
    const tb = new Date((b && (b.fecha_publicacion || b.created_at)) || 0).getTime();
    if (tb !== ta) return tb - ta;
    return ((b && b.id) || 0) - ((a && a.id) || 0);
}

/** Más visitada primero; desempata por recencia. */
function porVisitas(a, b) {
    const va = (a && a.visitas) || 0;
    const vb = (b && b.visitas) || 0;
    if (vb !== va) return vb - va;
    return porRecencia(a, b);
}

/**
 * Devuelve hasta `limite` noticias: la mitad más nuevas + la mitad más visitadas
 * (deduplicadas por id). Las más nuevas van primero. Nunca lanza.
 */
function seleccionarDestacadas(news, limite = LIMITE_DEFECTO) {
    if (!Array.isArray(news) || news.length === 0) return [];

    let lim = parseInt(limite, 10);
    if (!Number.isFinite(lim) || lim < 1) lim = LIMITE_DEFECTO;
    lim = Math.min(lim, MAX_LIMITE);

    const nuevasCant = Math.ceil(lim / 2);
    const visitadasCant = lim - nuevasCant;

    const nuevas = [...news].sort(porRecencia).slice(0, nuevasCant);
    const visitadas = [...news].sort(porVisitas).slice(0, visitadasCant);

    const vistos = new Set();
    const salida = [];
    for (const n of [...nuevas, ...visitadas]) {
        const id = n && n.id;
        if (id == null || vistos.has(id)) continue;
        vistos.add(id);
        salida.push(n);
        if (salida.length >= lim) break;
    }

    // Si aún falta cupo (p. ej. cuando "más nuevas" y "más visitadas" se solapan),
    // completar con las siguientes más recientes.
    if (salida.length < lim) {
        for (const n of [...news].sort(porRecencia)) {
            const id = n && n.id;
            if (id == null || vistos.has(id)) continue;
            vistos.add(id);
            salida.push(n);
            if (salida.length >= lim) break;
        }
    }

    return salida;
}

module.exports = { seleccionarDestacadas, porRecencia, porVisitas, MAX_LIMITE, LIMITE_DEFECTO };
