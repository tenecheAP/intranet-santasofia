const test = require('node:test');
const assert = require('node:assert');
const { _helpers } = require('./files.controller');

// --- normalizarRel --------------------------------------------------------
test('normalizarRel quita barras iniciales/finales y segmentos vacíos', () => {
    assert.equal(_helpers.normalizarRel('/a/b/'), 'a/b');
    assert.equal(_helpers.normalizarRel('a//b'), 'a/b');
    assert.equal(_helpers.normalizarRel('./a/./b'), 'a/b');
    assert.equal(_helpers.normalizarRel(''), '');
    assert.equal(_helpers.normalizarRel(null), '');
});

test('normalizarRel bloquea intentos de salir del área (..)', () => {
    assert.throws(() => _helpers.normalizarRel('../etc/passwd'));
    assert.throws(() => _helpers.normalizarRel('a/../../b'));
    assert.throws(() => _helpers.normalizarRel('..'));
});

// --- safeResolvePath ------------------------------------------------------
test('safeResolvePath encierra siempre dentro de UPLOADS_ROOT', () => {
    const { abs } = _helpers.safeResolvePath('documents/x.pdf');
    assert.ok(abs.startsWith(_helpers.UPLOADS_ROOT));
    assert.throws(() => _helpers.safeResolvePath('../secret'));
});

// --- sanearNombre ---------------------------------------------------------
test('sanearNombre elimina componentes de ruta y caracteres peligrosos', () => {
    assert.equal(_helpers.sanearNombre('../../hack.pdf'), 'hack.pdf');
    assert.equal(_helpers.sanearNombre('C:\\tmp\\x.pdf'), 'x.pdf');
    assert.equal(_helpers.sanearNombre('informe 2026 (1).pdf'), 'informe 2026 (1).pdf');
    assert.equal(_helpers.sanearNombre('a;b|c.pdf'), 'a_b_c.pdf');
});

// --- extensionPermitida ---------------------------------------------------
test('extensionPermitida acepta documentos/imágenes y bloquea activos', () => {
    assert.ok(_helpers.extensionPermitida('a.pdf'));
    assert.ok(_helpers.extensionPermitida('a.JPG'));
    assert.ok(_helpers.extensionPermitida('plan.xlsx'));
    assert.ok(!_helpers.extensionPermitida('a.php'));
    assert.ok(!_helpers.extensionPermitida('a.html'));
    assert.ok(!_helpers.extensionPermitida('a.js'));
    assert.ok(!_helpers.extensionPermitida('a.svg'));
    assert.ok(!_helpers.extensionPermitida('sinExtension'));
});

// --- formasPublicas -------------------------------------------------------
test('formasPublicas cubre el prefijo /uploads y el /sliders', () => {
    assert.deepEqual(_helpers.formasPublicas('pages/x.pdf'), ['/uploads/pages/x.pdf']);
    assert.deepEqual(
        _helpers.formasPublicas('sliders/x.jpg'),
        ['/uploads/sliders/x.jpg', '/sliders/x.jpg']
    );
});
