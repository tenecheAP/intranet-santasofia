'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { puedeGestionarPagina, filtrarPaginasPermitidas, tieneAccesoSeccionPaginas } = require('./permisos');

const superU = { rol: 'superuser', permisos: {} };
const editorTodas = { rol: 'editor', permisos: { secciones: ['paginas'] } };
const editorRestringido = { rol: 'editor', permisos: { secciones: ['paginas'], paginas: ['calidad', 'Biomedica'] } };
const editorOtraSeccion = { rol: 'editor', permisos: { secciones: ['noticias'] } };
const editorComodin = { rol: 'editor', permisos: { secciones: ['*'] } };
const editorPaginasComodin = { rol: 'editor', permisos: { secciones: ['paginas'], paginas: '*' } };

test('superusuario gestiona cualquier página', () => {
    assert.equal(puedeGestionarPagina(superU, 'lo-que-sea'), true);
});

test('editor con seccion paginas y sin lista gestiona todas (compatibilidad)', () => {
    assert.equal(puedeGestionarPagina(editorTodas, 'cualquiera'), true);
    assert.equal(puedeGestionarPagina(editorTodas, 'otra-mas'), true);
});

test('editor restringido solo gestiona sus slugs (case-insensitive)', () => {
    assert.equal(puedeGestionarPagina(editorRestringido, 'calidad'), true);
    assert.equal(puedeGestionarPagina(editorRestringido, 'BIOMEDICA'), true);
    assert.equal(puedeGestionarPagina(editorRestringido, 'financiera'), false);
});

test('editor sin la seccion paginas no gestiona nada', () => {
    assert.equal(puedeGestionarPagina(editorOtraSeccion, 'calidad'), false);
    assert.equal(puedeGestionarPagina(null, 'calidad'), false);
});

test('seccion comodin (*) da acceso a paginas', () => {
    assert.equal(tieneAccesoSeccionPaginas(editorComodin), true);
    assert.equal(puedeGestionarPagina(editorComodin, 'x'), true);
});

test("permisos.paginas = '*' otorga todas", () => {
    assert.equal(puedeGestionarPagina(editorPaginasComodin, 'cualquiera'), true);
});

test('filtrarPaginasPermitidas respeta la restriccion', () => {
    const paginas = [{ slug: 'calidad' }, { slug: 'financiera' }, { slug: 'biomedica' }];
    const r = filtrarPaginasPermitidas(editorRestringido, paginas).map(p => p.slug);
    assert.deepEqual(r, ['calidad', 'biomedica']);
    assert.equal(filtrarPaginasPermitidas(editorTodas, paginas).length, 3);
    assert.equal(filtrarPaginasPermitidas(superU, paginas).length, 3);
});
