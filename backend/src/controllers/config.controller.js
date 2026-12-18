const pool = require('../db/pool');

/**
 * Configuración editable por el administrador (tabla configuracion, clave/valor JSONB).
 * Hoy administra el enlace "Intranet antigua" que aparece como icono en el Header.
 */

const CLAVES_VALIDAS = new Set(['intranet_vieja', 'politica_password']);

const DEFAULTS = {
    intranet_vieja: {
        activo: false,
        etiqueta: 'Intranet antigua',
        url: '',
        abrir_nueva: true,
        ayuda: 'Acceso a la intranet anterior. Solo funciona dentro de la red del Hospital.'
    },
    politica_password: {
        activo: true,
        limite_ingresos: 5
    }
};

// Solo permite http(s) o rutas internas ("/..."); rechaza protocol-relative "//" y otros esquemas.
function sanitizeUrl(u) {
    const s = String(u || '').trim();
    if (!s) return '';
    if (/^https?:\/\//i.test(s)) return s.slice(0, 500);
    if (s.startsWith('/') && !s.startsWith('//')) return s.slice(0, 500);
    return '';
}

function normalizarIntranetVieja(v) {
    const o = (v && typeof v === 'object') ? v : {};
    return {
        activo: o.activo === true || o.activo === 'true',
        etiqueta: String(o.etiqueta || 'Intranet antigua').trim().slice(0, 80) || 'Intranet antigua',
        url: sanitizeUrl(o.url),
        abrir_nueva: o.abrir_nueva === undefined ? true : (o.abrir_nueva === true || o.abrir_nueva === 'true'),
        ayuda: String(o.ayuda || '').slice(0, 200)
    };
}

/**
 * Política de contraseña: cambio obligatorio del admin tras N ingresos
 * mientras siga usando la contraseña inicial.
 */
function normalizarPoliticaPassword(v) {
    const o = (v && typeof v === 'object') ? v : {};
    let limite = parseInt(o.limite_ingresos, 10);
    if (!Number.isFinite(limite) || limite < 1) limite = 5;
    if (limite > 100) limite = 100;
    return {
        activo: o.activo === true || o.activo === 'true',
        limite_ingresos: limite
    };
}

const NORMALIZADORES = {
    intranet_vieja: normalizarIntranetVieja,
    politica_password: normalizarPoliticaPassword
};

const getConfig = async (req, res) => {
    const { clave } = req.params;
    if (!CLAVES_VALIDAS.has(clave)) {
        return res.status(404).json({ error: 'Configuración no encontrada' });
    }
    try {
        const result = await pool.query('SELECT valor FROM configuracion WHERE clave = $1', [clave]);
        const valor = result.rows.length > 0 ? result.rows[0].valor : DEFAULTS[clave];
        res.json(valor);
    } catch (error) {
        console.error('Error al obtener configuración:', error);
        res.status(500).json({ error: 'Error al obtener la configuración' });
    }
};

const updateConfig = async (req, res) => {
    const { clave } = req.params;
    if (!CLAVES_VALIDAS.has(clave)) {
        return res.status(404).json({ error: 'Configuración no encontrada' });
    }
    const valor = NORMALIZADORES[clave](req.body);
    try {
        await pool.query(
            `INSERT INTO configuracion (clave, valor, updated_at) VALUES ($1, $2, CURRENT_TIMESTAMP)
             ON CONFLICT (clave) DO UPDATE SET valor = EXCLUDED.valor, updated_at = CURRENT_TIMESTAMP`,
            [clave, JSON.stringify(valor)]
        );
        res.json(valor);
    } catch (error) {
        console.error('Error al guardar configuración:', error);
        res.status(500).json({ error: 'Error al guardar la configuración' });
    }
};

module.exports = {
    getConfig,
    updateConfig
};
