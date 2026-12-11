const pool = require('../db/pool');
const { hashPassword, verifyPassword } = require('../utils/security');
const { generateToken } = require('../middleware/auth.middleware');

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

        const isValid = verifyPassword(password, user.password);
        if (!isValid) {
            return res.status(401).json({ error: 'Usuario o contraseña incorrectos' });
        }

        // Si la contraseña era texto plano antiguo, la actualizamos automáticamente a hash seguro
        if (!user.password.includes(':')) {
            try {
                const secureHash = hashPassword(password);
                await pool.query('UPDATE usuarios SET password = $1 WHERE id = $2', [secureHash, user.id]);
            } catch (upgradeErr) {
                console.warn('No se pudo auto-actualizar contraseña a hash:', upgradeErr.message);
            }
        }

        const token = generateToken(user);

        res.json({
            token,
            user: {
                id: user.id,
                username: user.username,
                nombre: user.nombre,
                rol: user.rol,
                permisos: user.permisos || {},
                debe_cambiar_password: !!user.debe_cambiar_password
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

        const isMatch = verifyPassword(currentPassword, result.rows[0].password);
        if (!isMatch) {
            return res.status(400).json({ error: 'La contraseña actual no es correcta' });
        }

        const newHash = hashPassword(newPassword);
        await pool.query(
            'UPDATE usuarios SET password = $1, debe_cambiar_password = false, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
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

