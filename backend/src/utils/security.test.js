'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { hashPassword, verifyPassword } = require('./security');

test('hashPassword devuelve formato "salt:hash"', async () => {
    const h = await hashPassword('SantaSofia.2026*');
    assert.equal(typeof h, 'string');
    assert.ok(h.includes(':'), 'debe contener separador salt:hash');
    const [salt, key] = h.split(':');
    assert.equal(salt.length, 32, 'salt de 16 bytes en hex');
    assert.equal(key.length, 128, 'hash de 64 bytes en hex');
});

test('hashPassword es asíncrono (no bloquea) y usa sal aleatoria', async () => {
    const p = hashPassword('misma-clave');
    assert.ok(p instanceof Promise, 'debe devolver una Promise');
    const a = await hashPassword('misma-clave');
    const b = await hashPassword('misma-clave');
    assert.notEqual(a, b, 'dos hashes de la misma clave deben diferir (sal distinta)');
});

test('verifyPassword acepta la contraseña correcta', async () => {
    const h = await hashPassword('SantaSofia.2026*');
    assert.equal(await verifyPassword('SantaSofia.2026*', h), true);
});

test('verifyPassword rechaza la contraseña incorrecta', async () => {
    const h = await hashPassword('SantaSofia.2026*');
    assert.equal(await verifyPassword('otra-clave', h), false);
});

test('verifyPassword devuelve false con entradas vacías', async () => {
    assert.equal(await verifyPassword('', 'salt:hash'), false);
    assert.equal(await verifyPassword('clave', ''), false);
    assert.equal(await verifyPassword(null, null), false);
});

test('verifyPassword no lanza si el hash tiene longitud inesperada', async () => {
    const h = await hashPassword('clave-larga-de-prueba');
    const [salt] = h.split(':');
    // hash truncado (simula corrupción): debe devolver false, no lanzar
    assert.equal(await verifyPassword('clave-larga-de-prueba', `${salt}:deadbeef`), false);
});

test('compatibilidad legada: contraseña en texto plano se compara directo', async () => {
    assert.equal(await verifyPassword('plano123', 'plano123'), true);
    assert.equal(await verifyPassword('otro', 'plano123'), false);
});
