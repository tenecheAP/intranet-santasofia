import client from './client';

export const getPublicPages = async (params = {}) => {
    let query = '';
    const queryParams = new URLSearchParams();
    if (params.seccion) queryParams.append('seccion', params.seccion);
    if (params.destacado !== undefined) queryParams.append('destacado', params.destacado);
    if (queryParams.toString()) query = `?${queryParams.toString()}`;

    const response = await client.get(`/pages${query}`);
    return response.data;
};

export const getPageBySlug = async (slug) => {
    const response = await client.get(`/pages/slug/${slug}`);
    return response.data;
};

export const getAllAdminPages = async () => {
    const response = await client.get('/pages/admin/all');
    return response.data;
};

export const createPage = async (formData) => {
    const response = await client.post('/pages', formData);
    return response.data;
};

export const updatePage = async (id, formData) => {
    const response = await client.put(`/pages/${id}`, formData);
    return response.data;
};

export const togglePageStatus = async (id) => {
    const response = await client.patch(`/pages/${id}/toggle-status`);
    return response.data;
};

export const deletePage = async (id) => {
    const response = await client.delete(`/pages/${id}`);
    return response.data;
};

// Sube una imagen para el editor de bloques y devuelve { url, nombre, peso }
export const uploadMedia = async (file) => {
    const fd = new FormData();
    fd.append('file', file);
    const response = await client.post('/pages/upload-media', fd);
    return response.data;
};

const pagesService = {
    getPublicPages,
    getPageBySlug,
    getAllAdminPages,
    createPage,
    updatePage,
    togglePageStatus,
    deletePage,
    uploadMedia
};

export default pagesService;

