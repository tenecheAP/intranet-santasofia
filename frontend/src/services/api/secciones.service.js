import client from './client';

/** Menú público: secciones activas con sus items (para la navegación). */
export const getMenu = async () => {
    const response = await client.get('/secciones');
    return Array.isArray(response.data) ? response.data : [];
};

/** Todas las secciones (incl. inactivas) e items — solo superusuario. */
export const getAllAdmin = async () => {
    const response = await client.get('/secciones/admin');
    return Array.isArray(response.data) ? response.data : [];
};

export const createSeccion = async (data) => {
    const response = await client.post('/secciones', data);
    return response.data;
};

export const updateSeccion = async (id, data) => {
    const response = await client.put(`/secciones/${id}`, data);
    return response.data;
};

export const deleteSeccion = async (id) => {
    const response = await client.delete(`/secciones/${id}`);
    return response.data;
};

export const reorderSecciones = async (orden) => {
    const response = await client.put('/secciones/orden', { orden });
    return response.data;
};

export const createItem = async (seccionId, data) => {
    const response = await client.post(`/secciones/${seccionId}/items`, data);
    return response.data;
};

export const updateItem = async (itemId, data) => {
    const response = await client.put(`/secciones/items/${itemId}`, data);
    return response.data;
};

export const deleteItem = async (itemId) => {
    const response = await client.delete(`/secciones/items/${itemId}`);
    return response.data;
};

export const reorderItems = async (orden) => {
    const response = await client.put('/secciones/items/orden', { orden });
    return response.data;
};

const seccionesService = {
    getMenu,
    getAllAdmin,
    createSeccion,
    updateSeccion,
    deleteSeccion,
    reorderSecciones,
    createItem,
    updateItem,
    deleteItem,
    reorderItems,
};

export default seccionesService;
