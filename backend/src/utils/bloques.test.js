'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { validateBloques, sanitizeHtml, contieneTipoBloque } = require('./bloques');

test('sanitizeHtml elimina <script> y manejadores on*', () => {
    const dirty = '<p>hola</p><script>alert(1)</script><img src=x onerror="alert(2)">';
    const clean = sanitizeHtml(dirty);
    assert.ok(!/script/i.test(clean), 'no debe quedar script');
    assert.ok(!/onerror/i.test(clean), 'no debe quedar onerror');
    assert.ok(clean.includes('<p>hola</p>'), 'conserva el contenido válido');
});

test('sanitizeHtml neutraliza javascript: en enlaces', () => {
    const clean = sanitizeHtml('<a href="javascript:alert(1)">x</a>');
    assert.ok(!/javascript:/i.test(clean), 'no debe quedar javascript:');
});

test('validateBloques rechaza lo que no es lista', () => {
    const r = validateBloques({ tipo: 'texto' });
    assert.equal(r.ok, false);
    assert.ok(r.errors.length > 0);
});

test('validateBloques acepta lista vacía / undefined', () => {
    assert.equal(validateBloques([]).ok, true);
    assert.equal(validateBloques(undefined).ok, true);
    assert.deepEqual(validateBloques(undefined).bloques, []);
});

test('validateBloques descarta tipos no permitidos con error', () => {
    const r = validateBloques([{ tipo: 'malware', datos: {} }, { tipo: 'texto', datos: { html: '<p>ok</p>' } }]);
    assert.equal(r.ok, false);
    assert.equal(r.bloques.length, 1);
    assert.equal(r.bloques[0].tipo, 'texto');
});

test('validateBloques sanea el HTML del bloque texto', () => {
    const r = validateBloques([{ tipo: 'texto', datos: { html: '<p>x</p><script>bad()</script>' } }]);
    assert.equal(r.ok, true);
    assert.ok(!/script/i.test(r.bloques[0].datos.html));
});

test('bloque enlace rechaza URLs peligrosas', () => {
    const r = validateBloques([{ tipo: 'enlace', datos: { texto: 'x', url: 'javascript:alert(1)' } }]);
    assert.equal(r.bloques[0].datos.url, '');
});

test('bloque enlace acepta http y rutas internas', () => {
    const r = validateBloques([
        { tipo: 'enlace', datos: { texto: 'a', url: 'https://hospital.co' } },
        { tipo: 'enlace', datos: { texto: 'b', url: '/documentos/x.pdf' } }
    ]);
    assert.equal(r.bloques[0].datos.url, 'https://hospital.co');
    assert.equal(r.bloques[1].datos.url, '/documentos/x.pdf');
});

test('bloque tabla normaliza columnas y filas a texto', () => {
    const r = validateBloques([{ tipo: 'tabla', datos: { columnas: ['A', 2], filas: [['x', null]] } }]);
    assert.deepEqual(r.bloques[0].datos.columnas, ['A', '2']);
    assert.deepEqual(r.bloques[0].datos.filas, [['x', '']]);
});

test('bloque imagen con ancho fuera de lista usa vacío', () => {
    const r = validateBloques([{ tipo: 'imagen', datos: { url: '/uploads/pages/a.png', ancho: '99' } }]);
    assert.equal(r.bloques[0].datos.ancho, '');
});

test('bloque columnas anida sub-bloques y corta la profundidad', () => {
    const r = validateBloques([{ tipo: 'columnas', datos: { n: 2, columnas: [[{ tipo: 'texto', datos: { html: 'c1' } }], []] } }]);
    assert.equal(r.ok, true);
    assert.equal(r.bloques[0].datos.n, 2);
    assert.equal(r.bloques[0].datos.columnas.length, 2);
    assert.equal(r.bloques[0].datos.columnas[0][0].tipo, 'texto');
});

test('bloque html se permite (permiso se valida aparte) pero se sanea', () => {
    const r = validateBloques([{ tipo: 'html', datos: { codigo: '<div onclick="x()">ok</div>' } }]);
    assert.equal(r.ok, true);
    assert.ok(!/onclick/i.test(r.bloques[0].datos.codigo));
});

test('genera id cuando falta y respeta el id provisto', () => {
    const r = validateBloques([{ tipo: 'divisor' }, { id: 'fixed-1', tipo: 'divisor' }]);
    assert.ok(r.bloques[0].id && r.bloques[0].id.length > 0);
    assert.equal(r.bloques[1].id, 'fixed-1');
});

test('contieneTipoBloque detecta html en el nivel raíz', () => {
    assert.equal(contieneTipoBloque([{ tipo: 'texto', datos: {} }, { tipo: 'html', datos: {} }], 'html'), true);
    assert.equal(contieneTipoBloque([{ tipo: 'texto', datos: {} }], 'html'), false);
});

test('contieneTipoBloque detecta html anidado dentro de columnas', () => {
    const bloques = [
        { tipo: 'columnas', datos: { n: 2, columnas: [[{ tipo: 'texto', datos: {} }], [{ tipo: 'html', datos: {} }]] } }
    ];
    assert.equal(contieneTipoBloque(bloques, 'html'), true);
});
