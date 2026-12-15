'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
    slugifySeccion,
    esUrlMenuValida,
    normalizarSeccion,
    normalizarItem,
    normalizarOrden,
} = require('./menu');

test('slugifySeccion quita acentos, espacios y símbolos', () => {
    assert.equal(slugifySeccion('Gestión de Calidad'), 'gestion-de-calidad');
    assert.equal(slugifySeccion('  Área Jurídica  '), 'area-juridica');
    assert.equal(slugifySeccion('a---b'), 'a-b');
});

test('slugifySeccion limita longitud', () => {
    assert.ok(slugifySeccion('x'.repeat(200)).length <= 60);
});

test('esUrlMenuValida acepta rutas internas y http(s)', () => {
    assert.equal(esUrlMenuValida('/procesos/mapa'), true);
    assert.equal(esUrlMenuValida('https://mail.google.com/'), true);
    assert.equal(esUrlMenuValida('http://192.168.40.101/LABWEB/'), true);
});

test('esUrlMenuValida rechaza esquemas peligrosos y vacíos', () => {
    assert.equal(esUrlMenuValida('javascript:alert(1)'), false);
    assert.equal(esUrlMenuValida('data:text/html,xxx'), false);
    assert.equal(esUrlMenuValida(''), false);
    assert.equal(esUrlMenuValida(null), false);
});

test('esUrlMenuValida rechaza URLs protocol-relative y evasiones', () => {
    assert.equal(esUrlMenuValida('//evil.com'), false);
    assert.equal(esUrlMenuValida('/\\evil.com'), false);
    assert.equal(esUrlMenuValida('/procesos/mapa'), true);
});

test('normalizarSeccion exige nombre y deriva slug', () => {
    const r = normalizarSeccion({ nombre: 'Más Secciones' });
    assert.equal(r.ok, true);
    assert.equal(r.value.slug, 'mas-secciones');
    assert.equal(r.value.orden, 0);
    assert.equal(r.value.activo, true);
});

test('normalizarSeccion rechaza sin nombre', () => {
    assert.equal(normalizarSeccion({ slug: 'x' }).ok, false);
    assert.equal(normalizarSeccion(null).ok, false);
});

test('normalizarItem valida título y url', () => {
    assert.equal(normalizarItem({ titulo: 'X', url: 'javascript:1' }).ok, false);
    assert.equal(normalizarItem({ titulo: '', url: '/x' }).ok, false);
    const ok = normalizarItem({ titulo: '  Mapa  ', url: ' /procesos/mapa ', orden: '3' });
    assert.equal(ok.ok, true);
    assert.deepEqual(ok.value, { titulo: 'Mapa', url: '/procesos/mapa', orden: 3, activo: true });
});

test('normalizarOrden filtra ids inválidos', () => {
    const r = normalizarOrden([{ id: 1, orden: 2 }, { id: 'x', orden: 1 }, { orden: 9 }, { id: 5, orden: '0' }]);
    assert.equal(r.ok, true);
    assert.deepEqual(r.value, [{ id: 1, orden: 2 }, { id: 5, orden: 0 }]);
});

test('normalizarOrden rechaza no-listas', () => {
    assert.equal(normalizarOrden({}).ok, false);
    assert.equal(normalizarOrden(null).ok, false);
});
