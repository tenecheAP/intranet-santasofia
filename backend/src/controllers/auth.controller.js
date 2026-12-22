const pool = require('../db/pool');
const { hashPassword, verifyPassword } = require('../utils/security');
const { generateToken } = require('../middleware/auth.middleware');

/**
 * Lee la política de contraseña del panel (tabla configuracion) con default seguro.
 */
async function getPoliticaPassword() {
    try {
        const r = await pool.query("SELECT valor FROM configuracion WHERE clave = 'politica_password'");
        if (r.rows.length > 0) {
            const v = r.rows[0].valor || {};
            let limite = parseInt(v.limite_ingresos, 10);
            if (!Number.isFinite(limite) || limite < 1) limite = 5;
            return { activo: v.activo !== false, limite };
        }
    } catch (e) { /* tabla/valor ausente: usar default */ }
    return { activo: true, limite: 5 };
}

/**
 * Iniciar sesión con usuario y contraseña
 */
const login = async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ error: 'Usuario y contraseña son requeridos' });
    }

    try {
        const result = await pool.query(
            'SELECT * FROM usuarios WHERE LOWER(username) = LOWER($1)',
            [username.trim()]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Usuario o contraseña incorrectos' });
        }

        const user = result.rows[0];

        if (user.activo === false) {
            return res.status(403).json({ error: 'Esta cuenta ha sido desactivada. Consulta con el Superusuario.' });
        }

        const isValid = await verifyPassword(password, user.password);
        if (!isValid) {
            return res.status(401).json({ error: 'Usuario o contraseña incorrectos' });
        }

        // Si la contraseña era texto plano antiguo, la actualizamos automáticamente a hash seguro
        if (!user.password.includes(':')) {
            try {
                const secureHash = await hashPassword(password);
                await pool.query('UPDATE usuarios SET password = $1 WHERE id = $2', [secureHash, user.id]);
            } catch (upgradeErr) {
                console.warn('No se pudo auto-actualizar contraseña a hash:', upgradeErr.message);
            }
        }

        const token = generateToken(user);

        // Política de contraseña del admin: aviso desde el 1er ingreso y forzado al límite,
        // mientras siga usando la contraseña inicial (aún sin cambiar).
        let restantes = null;
        let limitePassword = null;
        let avisoPassword = null;
        if (user.rol === 'superuser' && user.password_inicial) {
            const politica = await getPoliticaPassword();
            if (politica.activo) {
                limitePassword = politica.limite;
                const nuevosIngresos = (user.ingresos || 0) + 1;
                restantes = Math.max(0, politica.limite - nuevosIngresos);
                if (nuevosIngresos >= politica.limite) {
                    await pool.query('UPDATE usuarios SET ingresos = $1, debe_cambiar_password = true WHERE id = $2', [nuevosIngresos, user.id]);
                    user.debe_cambiar_password = true;
                } else {
                    await pool.query('UPDATE usuarios SET ingresos = $1 WHERE id = $2', [nuevosIngresos, user.id]);
                    avisoPassword = `Aviso: deberás cambiar tu contraseña en ${restantes} ingreso(s); será obligatorio en el ingreso N°${politica.limite}.`;
                }
                user.ingresos = nuevosIngresos;
            }
        }

        res.json({
            token,
            user: {
                id: user.id,
                username: user.username,
                nombre: user.nombre,
                rol: user.rol,
                permisos: user.permisos || {},
                debe_cambiar_password: !!user.debe_cambiar_password,
                ingresos: user.ingresos || 0,
                restantes,
                limite_password: limitePassword,
                aviso_password: avisoPassword
            }
        });
    } catch (error) {
        console.error('Error en login:', error);
        res.status(500).json({ error: 'Error interno en el servidor de autenticación' });
    }
};

/**
 * Obtener perfil del usuario en sesión
 */
const getMe = async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT id, username, nombre, rol, permisos, activo, COALESCE(debe_cambiar_password, false) as debe_cambiar_password FROM usuarios WHERE id = $1',
            [req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Usuario no encontrado' });
        }

        res.json({ user: result.rows[0] });
    } catch (error) {
        console.error('Error en getMe:', error);
        res.status(500).json({ error: 'Error al obtener datos del usuario' });
    }
};

/**
 * Cambiar contraseña propia
 */
const changePassword = async (req, res) => {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
        return res.status(400).json({ error: 'Debes proporcionar la contraseña actual y la nueva' });
    }

    if (newPassword.length < 8) {
        return res.status(400).json({ error: 'La nueva contraseña debe tener al menos 8 caracteres' });
    }

    if (currentPassword === newPassword) {
        return res.status(400).json({ error: 'La nueva contraseña no puede ser igual a la actual' });
    }

    try {
        const result = await pool.query('SELECT password FROM usuarios WHERE id = $1', [req.user.id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Usuario no encontrado' });
        }

        const isMatch = await verifyPassword(currentPassword, result.rows[0].password);
        if (!isMatch) {
            return res.status(400).json({ error: 'La contraseña actual no es correcta' });
        }

        const newHash = await hashPassword(newPassword);
        await pool.query(
            'UPDATE usuarios SET password = $1, debe_cambiar_password = false, password_inicial = false, ingresos = 0, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
            [newHash, req.user.id]
        );

        res.json({ 
            message: 'Contraseña actualizada con éxito',
            debe_cambiar_password: false 
        });
    } catch (error) {
        console.error('Error al cambiar contraseña:', error);
        res.status(500).json({ error: 'Error interno al cambiar la contraseña' });
    }
};

module.exports = {
    login,
    getMe,
    changePassword
};

