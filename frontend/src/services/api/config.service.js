import client from './client';

/** Lectura pública de una configuración concreta (p. ej. 'intranet_vieja'). */
const getConfig = async (clave) => {
    try {
        const response = await client.get(`/config/${clave}`);
        return response.data;
    } catch (error) {
        console.error('Error fetching config:', error);
        throw error;
    }
};

/** Guarda una configuración (solo superusuario). */
const updateConfig = async (clave, valor) => {
    try {
        const response = await client.put(`/config/${clave}`, valor);
        return response.data;
    } catch (error) {
        console.error('Error updating config:', error);
        throw error;
    }
};

const configService = {
    getConfig,
    updateConfig,
};

export default configService;
