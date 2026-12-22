const pool = require('../db/pool');

/**
 * Configuración editable por el administrador (tabla configuracion, clave/valor JSONB).
 * Hoy administra el enlace "Intranet antigua" que aparece como icono en el Header.
 */

const CLAVES_VALIDAS = new Set(['intranet_vieja', 'politica_password', 'menu_admin', 'accesos_rapidos']);

// Lista GLOBAL de accesos rápidos (barra lateral izquierda). El admin la edita;
// cada usuario puede personalizarla encima (favoritos en usuarios.accesos_rapidos).
// IMPORTANTE: poner la URL real del Moodle (por defecto queda un marcador).
const ACCESOS_RAPIDOS_DEFAULT = {
    items: [
        { titulo: 'Noticias', url: '/noticias', icono: '📰' },
        { titulo: 'Gestión Documental', url: '/documental', icono: '📁' },
        { titulo: 'Directorio Telefónico', url: '/institucional/directorio', icono: '☎️' },
        { titulo: 'Mesa de Ayuda', url: '/mesa-de-ayuda', icono: '🛠️' },
        { titulo: 'Sistemas', url: '/sistemas', icono: '💻' },
        { titulo: 'Indicadores', url: '/indicadores', icono: '📊' },
        { titulo: 'Moodle — Gestión de Conocimiento', url: 'https://moodle.santasofia.com.co/moodle/login/index.php', icono: '🎓' }
    ]
};

const MENU_ADMIN_DEFAULT = {
    secciones: [
        {
            titulo: 'Contenido',
            items: [
                { label: 'Gestionar Slider', url: '/admin/slider', icon: '', perm: 'slider' },
                { label: 'Gestionar Noticias', url: '/admin/news', icon: '', perm: 'noticias' },
                { label: 'Páginas y Artículos', url: '/admin/paginas', icon: 'fas fa-file-alt', perm: 'paginas' },
                { label: 'Gestionar Directorio', url: '/admin/directorio', icon: 'fas fa-phone', perm: 'directorio' }
            ]
        },
        {
            titulo: 'Sistema',
            items: [
                { label: 'Gestionar Sistemas', url: '/admin/sistemas', icon: '', perm: 'sistemas' },
                { label: 'Gestionar Notificaciones', url: '/admin/notificaciones', icon: '', perm: 'notificaciones' },
                { label: 'Panel de Analíticas', url: '/admin/analytics', icon: '', perm: 'analytics' }
            ]
        },
        {
            titulo: 'Administración',
            superuserOnly: true,
            items: [
                { label: 'Usuarios y Roles', url: '/admin/usuarios', icon: 'fas fa-users-cog', superuserOnly: true },
                { label: 'Secciones del Menú', url: '/admin/secciones', icon: 'fas fa-bars', superuserOnly: true },
                { label: 'Editor del menú admin', url: '/admin/menu-admin', icon: 'fas fa-list', superuserOnly: true },
                { label: 'Configuración del sitio', url: '/admin/configuracion', icon: 'fas fa-gear', superuserOnly: true },
                { label: 'Gestor de Archivos', url: '/admin/archivos', icon: 'fas fa-folder-tree', superuserOnly: true }
            ]
        }
    ]
};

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
    },
    menu_admin: MENU_ADMIN_DEFAULT,
    accesos_rapidos: ACCESOS_RAPIDOS_DEFAULT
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

/**
 * Menú del panel de administración (editable): secciones → items.
 * item: { label, url, icon?, perm?, superuserOnly? }
 */
function normalizarMenuAdmin(v) {
    const o = (v && typeof v === 'object') ? v : {};
    const seccionesIn = Array.isArray(o.secciones) ? o.secciones : MENU_ADMIN_DEFAULT.secciones;
    const secciones = [];
    for (const s of seccionesIn.slice(0, 20)) {
        if (!s || typeof s !== 'object') continue;
        const itemsIn = Array.isArray(s.items) ? s.items : [];
        const items = [];
        for (const it of itemsIn.slice(0, 50)) {
            if (!it || typeof it !== 'object') continue;
            const url = sanitizeUrl(it.url);
            const label = String(it.label || '').trim().slice(0, 80);
            if (!label || !url) continue;
            const item = { label, url, icon: String(it.icon || '').trim().slice(0, 60) };
            const perm = String(it.perm || '').trim().slice(0, 40);
            if (perm) item.perm = perm;
            if (it.superuserOnly === true || it.superuserOnly === 'true') item.superuserOnly = true;
            items.push(item);
        }
        const titulo = String(s.titulo || '').trim().slice(0, 60);
        if (!items.length && !titulo) continue;
        const sec = { titulo: titulo || 'Sección', items };
        if (s.superuserOnly === true || s.superuserOnly === 'true') sec.superuserOnly = true;
        secciones.push(sec);
    }
    return { secciones: secciones.length ? secciones : MENU_ADMIN_DEFAULT.secciones };
}

/**
 * Accesos rápidos (barra izquierda): lista global { items: [{titulo,url,icono}] }.
 */
function normalizarAccesosRapidos(v) {
    const o = (v && typeof v === 'object') ? v : {};
    const itemsIn = Array.isArray(o.items) ? o.items : (Array.isArray(v) ? v : ACCESOS_RAPIDOS_DEFAULT.items);
    const items = [];
    for (const it of itemsIn.slice(0, 30)) {
        if (!it || typeof it !== 'object') continue;
        const titulo = String(it.titulo || '').trim().slice(0, 60);
        const url = sanitizeUrl(it.url);
        if (!titulo || !url) continue;
        items.push({ titulo, url, icono: String(it.icono || '').trim().slice(0, 8) });
    }
    return { items };
}

const NORMALIZADORES = {
    intranet_vieja: normalizarIntranetVieja,
    politica_password: normalizarPoliticaPassword,
    menu_admin: normalizarMenuAdmin,
    accesos_rapidos: normalizarAccesosRapidos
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
