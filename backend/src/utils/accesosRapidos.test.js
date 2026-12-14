'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { sanitizeAccesosRapidos, esUrlValida, MAX_ACCESOS } = require('./accesosRapidos');

test('esUrlValida acepta rutas internas y http(s)', () => {
    assert.equal(esUrlValida('/noticias'), true);
    assert.equal(esUrlValida('https://mail.google.com/'), true);
    assert.equal(esUrlValida('http://192.168.40.101/LABWEB/'), true);
});

test('esUrlValida rechaza esquemas peligrosos o vacíos', () => {
    assert.equal(esUrlValida('javascript:alert(1)'), false);
    assert.equal(esUrlValida('data:text/html;base64,xxx'), false);
    assert.equal(esUrlValida(''), false);
    assert.equal(esUrlValida(null), false);
});

test('sanitizeAccesosRapidos no-array devuelve []', () => {
    assert.deepEqual(sanitizeAccesosRapidos(null), []);
    assert.deepEqual(sanitizeAccesosRapidos({}), []);
    assert.deepEqual(sanitizeAccesosRapidos('x'), []);
});

test('sanitizeAccesosRapidos limpia y conserva elementos válidos', () => {
    const r = sanitizeAccesosRapidos([
        { titulo: '  Noticias  ', url: '/noticias', icono: '📰' },
        { titulo: 'Sistemas', url: 'https://example.com' },
    ]);
    assert.deepEqual(r, [
        { titulo: 'Noticias', url: '/noticias', icono: '📰' },
        { titulo: 'Sistemas', url: 'https://example.com' },
    ]);
});

test('sanitizeAccesosRapidos descarta inválidos y duplicados', () => {
    const r = sanitizeAccesosRapidos([
        { titulo: 'Malo', url: 'javascript:alert(1)' },
        { titulo: '', url: '/x' },
        { titulo: 'Ok', url: '/noticias' },
        { titulo: 'Duplicado', url: '/noticias' },
        null,
        'texto',
    ]);
    assert.deepEqual(r, [{ titulo: 'Ok', url: '/noticias' }]);
});

test('sanitizeAccesosRapidos limita a MAX_ACCESOS', () => {
    const muchos = Array.from({ length: MAX_ACCESOS + 5 }, (_, i) => ({ titulo: `A${i}`, url: `/p/${i}` }));
    assert.equal(sanitizeAccesosRapidos(muchos).length, MAX_ACCESOS);
});

test('sanitizeAccesosRapidos recorta títulos largos', () => {
    const largo = 'x'.repeat(200);
    const r = sanitizeAccesosRapidos([{ titulo: largo, url: '/y' }]);
    assert.equal(r[0].titulo.length, 80);
});
