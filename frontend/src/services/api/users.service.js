import client from './client';

export const getUsers = async () => {
    try {
        const response = await client.get('/users');
        return response.data;
    } catch (error) {
        console.error('Error al obtener usuarios:', error);
        throw error;
    }
};

export const createUser = async (userData) => {
    try {
        const response = await client.post('/users', userData);
        return response.data;
    } catch (error) {
        let msg = 'Error al crear usuario';
        try {
            const parsed = JSON.parse(error.message);
            if (parsed.error) msg = parsed.error;
        } catch (e) {
            if (error.message) msg = error.message;
        }
        throw new Error(msg);
    }
};

export const updateUser = async (id, userData) => {
    try {
        const response = await client.put(`/users/${id}`, userData);
        return response.data;
    } catch (error) {
        let msg = 'Error al actualizar usuario';
        try {
            const parsed = JSON.parse(error.message);
            if (parsed.error) msg = parsed.error;
        } catch (e) {
            if (error.message) msg = error.message;
        }
        throw new Error(msg);
    }
};

export const resetPassword = async (id, newPassword) => {
    try {
        const response = await client.put(`/users/${id}/password`, { newPassword });
        return response.data;
    } catch (error) {
        let msg = 'Error al restablecer contraseña';
        try {
            const parsed = JSON.parse(error.message);
            if (parsed.error) msg = parsed.error;
        } catch (e) {
            if (error.message) msg = error.message;
        }
        throw new Error(msg);
    }
};

export const deleteUser = async (id) => {
    try {
        const response = await client.delete(`/users/${id}`);
        return response.data;
    } catch (error) {
        let msg = 'Error al eliminar usuario';
        try {
            const parsed = JSON.parse(error.message);
            if (parsed.error) msg = parsed.error;
        } catch (e) {
            if (error.message) msg = error.message;
        }
        throw new Error(msg);
    }
};

const usersService = {
    getUsers,
    createUser,
    updateUser,
    resetPassword,
    deleteUser
};

export default usersService;

