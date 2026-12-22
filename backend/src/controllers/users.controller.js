const pool = require('../db/pool');
const { hashPassword } = require('../utils/security');
const { sanitizeAccesosRapidos } = require('../utils/accesosRapidos');

/**
 * Obtener los accesos rápidos del usuario en sesión (cualquier usuario autenticado)
 */
const getMisAccesos = async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT COALESCE(accesos_rapidos, '[]'::jsonb) AS accesos FROM usuarios WHERE id = $1",
            [req.user.id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Usuario no encontrado' });
        }
        res.json(result.rows[0].accesos || []);
    } catch (error) {
        console.error('Error al obtener accesos rápidos:', error);
        res.status(500).json({ error: 'Error al obtener los accesos rápidos' });
    }
};

/**
 * Reemplazar los accesos rápidos del usuario en sesión (cualquier usuario autenticado)
 */
const updateMisAccesos = async (req, res) => {
    const accesos = sanitizeAccesosRapidos(req.body && req.body.accesos);
    try {
        const result = await pool.query(
            `UPDATE usuarios
             SET accesos_rapidos = $1::jsonb, updated_at = CURRENT_TIMESTAMP
             WHERE id = $2
             RETURNING accesos_rapidos`,
            [JSON.stringify(accesos), req.user.id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Usuario no encontrado' });
        }
        res.json(result.rows[0].accesos_rapidos || []);
    } catch (error) {
        console.error('Error al actualizar accesos rápidos:', error);
        res.status(500).json({ error: 'Error al guardar los accesos rápidos' });
    }
};

/**
 * Obtener todos los usuarios (solo Superusuario)
 */
const getAllUsers = async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT id, username, nombre, rol, permisos, activo, COALESCE(debe_cambiar_password, false) as debe_cambiar_password, created_at, updated_at FROM usuarios ORDER BY id ASC'
        );
        res.json(result.rows);
    } catch (error) {
        console.error('Error al obtener usuarios:', error);
        res.status(500).json({ error: 'Error al obtener la lista de usuarios' });
    }
};

/**
 * Crear un nuevo usuario con rol y permisos específicos
 */
const createUser = async (req, res) => {
    const { username, password, nombre, rol, permisos, activo, debe_cambiar_password } = req.body;

    if (!username || !password || !nombre) {
        return res.status(400).json({ error: 'Usuario, contraseña y nombre completo son obligatorios' });
    }

    if (password.length < 6) {
        return res.status(400).json({ error: 'La contraseña debe tener mínimo 6 caracteres' });
    }

    const cleanUsername = username.trim().toLowerCase();

    try {
        const exists = await pool.query('SELECT id FROM usuarios WHERE LOWER(username) = $1', [cleanUsername]);
        if (exists.rows.length > 0) {
            return res.status(400).json({ error: `El nombre de usuario "${cleanUsername}" ya existe` });
        }

        const hashedPassword = await hashPassword(password);
        const userRol = rol || 'editor';
        const userPermisos = permisos || { secciones: [], categorias_documentos: [] };
        const userActivo = activo !== undefined ? activo : true;
        const userDebeCambiar = debe_cambiar_password !== undefined ? !!debe_cambiar_password : true;

        const result = await pool.query(
            `INSERT INTO usuarios (username, password, nombre, rol, permisos, activo, debe_cambiar_password)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             RETURNING id, username, nombre, rol, permisos, activo, debe_cambiar_password, created_at`,
            [cleanUsername, hashedPassword, nombre.trim(), userRol, userPermisos, userActivo, userDebeCambiar]
        );

        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Error al crear usuario:', error);
        res.status(500).json({ error: 'Error interno al registrar el usuario' });
    }
};

/**
 * Actualizar datos, rol o permisos de un usuario
 */
const updateUser = async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const { nombre, rol, permisos, activo, debe_cambiar_password } = req.body;

    try {
        const current = await pool.query('SELECT * FROM usuarios WHERE id = $1', [id]);
        if (current.rows.length === 0) {
            return res.status(404).json({ error: 'Usuario no encontrado' });
        }

        const userToUpdate = current.rows[0];

        // Evitar que el superusuario se desactive o se quite el rol de superusuario a sí mismo
        if (req.user.id === id) {
            if (activo === false) {
                return res.status(400).json({ error: 'No puedes desactivar tu propia cuenta de superusuario' });
            }
            if (rol && rol !== 'superuser') {
                return res.status(400).json({ error: 'No puedes degradar tu propio rol de superusuario' });
            }
        }

        const newNombre = nombre ? nombre.trim() : userToUpdate.nombre;
        const newRol = rol || userToUpdate.rol;
        const newPermisos = permisos !== undefined ? permisos : userToUpdate.permisos;
        const newActivo = activo !== undefined ? activo : userToUpdate.activo;
        const newDebeCambiar = debe_cambiar_password !== undefined ? !!debe_cambiar_password : userToUpdate.debe_cambiar_password;

        const result = await pool.query(
            `UPDATE usuarios 
             SET nombre = $1, rol = $2, permisos = $3, activo = $4, debe_cambiar_password = $5, updated_at = CURRENT_TIMESTAMP
             WHERE id = $6
             RETURNING id, username, nombre, rol, permisos, activo, debe_cambiar_password, updated_at`,
            [newNombre, newRol, newPermisos, newActivo, newDebeCambiar, id]
        );

        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error al actualizar usuario:', error);
        res.status(500).json({ error: 'Error al actualizar el usuario' });
    }
};

/**
 * Restablecer contraseña de cualquier usuario (solo Superusuario)
 */
const resetPassword = async (req, res) => {
    const id = parseInt(req.params.id, 10);
    const { newPassword } = req.body;

    if (!newPassword || newPassword.length < 6) {
        return res.status(400).json({ error: 'La nueva contraseña debe tener al menos 6 caracteres' });
    }

    try {
        const hashedPassword = await hashPassword(newPassword);
        const result = await pool.query(
            'UPDATE usuarios SET password = $1, debe_cambiar_password = true, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING id, username',
            [hashedPassword, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Usuario no encontrado' });
        }

        res.json({ message: `Contraseña de "${result.rows[0].username}" restablecida correctamente (deberá cambiarla al ingresar)` });
    } catch (error) {
        console.error('Error al restablecer contraseña:', error);
        res.status(500).json({ error: 'Error al restablecer la contraseña' });
    }
};

/**
 * Eliminar un usuario
 */
const deleteUser = async (req, res) => {
    const id = parseInt(req.params.id, 10);

    if (req.user.id === id) {
        return res.status(400).json({ error: 'No puedes eliminar tu propia cuenta en sesión' });
    }

    try {
        // Verificar si es el único superusuario
        const target = await pool.query('SELECT rol FROM usuarios WHERE id = $1', [id]);
        if (target.rows.length === 0) {
            return res.status(404).json({ error: 'Usuario no encontrado' });
        }

        if (target.rows[0].rol === 'superuser') {
            const superCount = await pool.query("SELECT COUNT(*) FROM usuarios WHERE rol = 'superuser'");
            if (parseInt(superCount.rows[0].count, 10) <= 1) {
                return res.status(400).json({ error: 'No se puede eliminar el único superusuario del sistema' });
            }
        }

        await pool.query('DELETE FROM usuarios WHERE id = $1', [id]);
        res.json({ message: 'Usuario eliminado exitosamente' });
    } catch (error) {
        console.error('Error al eliminar usuario:', error);
        res.status(500).json({ error: 'Error al eliminar el usuario' });
    }
};

module.exports = {
    getMisAccesos,
    updateMisAccesos,
    getAllUsers,
    createUser,
    updateUser,
    resetPassword,
    deleteUser
};

