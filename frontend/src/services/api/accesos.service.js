import client from './client';

/**
 * Accesos rápidos (favoritos) del usuario en sesión.
 * El backend los guarda por usuario (columna usuarios.accesos_rapidos).
 */

const getMisAccesos = async () => {
    try {
        const response = await client.get('/users/me/accesos-rapidos');
        return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
        console.error('Error fetching accesos rápidos:', error);
        throw error;
    }
};

const updateMisAccesos = async (accesos) => {
    try {
        const response = await client.put('/users/me/accesos-rapidos', { accesos });
        return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
        console.error('Error updating accesos rápidos:', error);
        throw error;
    }
};

const accesosService = {
    getMisAccesos,
    updateMisAccesos,
};

export default accesosService;
