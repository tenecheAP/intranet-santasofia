'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { seleccionarDestacadas, MAX_LIMITE } = require('./noticias');

const N = (id, fecha, visitas) => ({ id, fecha_publicacion: fecha, created_at: fecha, visitas });

test('lista vacía o no-array → []', () => {
    assert.deepEqual(seleccionarDestacadas([], 6), []);
    assert.deepEqual(seleccionarDestacadas(null, 6), []);
});

test('un solo elemento → ese elemento', () => {
    const r = seleccionarDestacadas([N(1, '2026-01-01', 0)], 6);
    assert.equal(r.length, 1);
    assert.equal(r[0].id, 1);
});

test('incluye las más nuevas primero', () => {
    const news = [
        N(1, '2026-01-01', 0),
        N(2, '2026-06-01', 0),
        N(3, '2026-03-01', 0),
    ];
    const r = seleccionarDestacadas(news, 2);
    assert.deepEqual(r.map(x => x.id), [2, 3]); // 2026-06 y 2026-03
});

test('incluye además las más visitadas aunque sean antiguas', () => {
    const news = [
        N(1, '2026-01-01', 100), // antigua pero muy visitada
        N(2, '2026-06-01', 0),
        N(3, '2026-05-01', 0),
        N(4, '2026-04-01', 0),
    ];
    const r = seleccionarDestacadas(news, 4);
    const ids = r.map(x => x.id);
    assert.ok(ids.includes(1), 'incluye la más visitada antigua');
    assert.ok(ids.includes(2) && ids.includes(3), 'incluye las nuevas');
});

test('no repite elementos (intersección nuevas/visitadas)', () => {
    const news = [
        N(1, '2026-06-01', 50),
        N(2, '2026-05-01', 40),
        N(3, '2026-04-01', 30),
    ];
    const r = seleccionarDestacadas(news, 6);
    const ids = r.map(x => x.id);
    assert.equal(new Set(ids).size, ids.length, 'sin duplicados');
    assert.equal(ids.length, 3, 'no inventa más de los que hay');
});

test('respeta el límite', () => {
    const news = Array.from({ length: 20 }, (_, i) => N(i + 1, `2026-01-${String(i + 1).padStart(2, '0')}`, i));
    assert.equal(seleccionarDestacadas(news, 6).length, 6);
    assert.equal(seleccionarDestacadas(news, 2).length, 2);
});

test('límite inválido usa el valor por defecto', () => {
    const news = Array.from({ length: 20 }, (_, i) => N(i + 1, `2026-01-01`, i));
    assert.equal(seleccionarDestacadas(news, 0).length, 6);
    assert.equal(seleccionarDestacadas(news, 'x').length, 6);
});

test('nunca supera MAX_LIMITE', () => {
    const news = Array.from({ length: 50 }, (_, i) => N(i + 1, '2026-01-01', i));
    assert.equal(seleccionarDestacadas(news, 99).length, MAX_LIMITE);
});
