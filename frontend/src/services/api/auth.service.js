import client from './client';

export const login = async (username, password) => {
    try {
        const response = await client.post('/auth/login', { username, password });
        return response.data;
    } catch (error) {
        let msg = 'Error al iniciar sesión';
        try {
            const parsed = JSON.parse(error.message);
            if (parsed.error) msg = parsed.error;
        } catch (e) {
            if (error.message) msg = error.message;
        }
        throw new Error(msg);
    }
};

export const getMe = async () => {
    try {
        const response = await client.get('/auth/me');
        return response.data;
    } catch (error) {
        console.error('Error al obtener datos de sesión:', error);
        throw error;
    }
};

export const changePassword = async (currentPassword, newPassword) => {
    try {
        const response = await client.post('/auth/change-password', { currentPassword, newPassword });
        return response.data;
    } catch (error) {
        let msg = 'Error al cambiar contraseña';
        try {
            const parsed = JSON.parse(error.message);
            if (parsed.error) msg = parsed.error;
        } catch (e) {
            if (error.message) msg = error.message;
        }
        throw new Error(msg);
    }
};

const authService = {
    login,
    getMe,
    changePassword
};

export default authService;

