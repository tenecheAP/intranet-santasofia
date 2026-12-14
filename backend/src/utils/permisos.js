'use strict';

/**
 * Permisos de páginas.
 *
 * Compatibilidad hacia atrás: si el usuario tiene la sección 'paginas' (o '*') y
 * NO define permisos.paginas, puede gestionar TODAS las páginas (comportamiento
 * histórico de la intranet).
 *
 * Si define permisos.paginas:
 *   - '*'               => todas las páginas
 *   - arreglo de slugs  => solo esas páginas
 */

function esSuperusuario(user) {
    return !!user && user.rol === 'superuser';
}

function tieneAccesoSeccionPaginas(user) {
    if (esSuperusuario(user)) return true;
    const secciones = (user && user.permisos && user.permisos.secciones) || [];
    return Array.isArray(secciones) && (secciones.includes('*') || secciones.includes('paginas'));
}

// ¿El usuario está limitado a un subconjunto de páginas?
function estaRestringidoAAlgunasPaginas(user) {
    if (esSuperusuario(user)) return false;
    const p = user && user.permisos ? user.permisos.paginas : undefined;
    if (p === undefined || p === null || p === '*') return false;
    return Array.isArray(p);
}

function normalizarSlug(s) {
    return String(s || '').trim().toLowerCase();
}

function puedeGestionarPagina(user, slug) {
    if (!tieneAccesoSeccionPaginas(user)) return false;
    if (!estaRestringidoAAlgunasPaginas(user)) return true;
    const lista = user.permisos.paginas.map(normalizarSlug);
    return lista.includes(normalizarSlug(slug));
}

// Filtra una lista de páginas (con .slug) a las que el usuario puede gestionar.
function filtrarPaginasPermitidas(user, paginas) {
    if (!Array.isArray(paginas)) return [];
    if (esSuperusuario(user) || !estaRestringidoAAlgunasPaginas(user)) return paginas;
    return paginas.filter(p => puedeGestionarPagina(user, p && p.slug));
}

module.exports = {
    esSuperusuario,
    tieneAccesoSeccionPaginas,
    estaRestringidoAAlgunasPaginas,
    puedeGestionarPagina,
    filtrarPaginasPermitidas
};
