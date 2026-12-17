import client from './client';

const getNews = async () => {
    try {
        const response = await client.get('/news');
        return response.data;
    } catch (error) {
        console.error('Error fetching news:', error);
        throw error;
    }
};

const getNewsById = async (id) => {
    try {
        const response = await client.get(`/news/${id}`);
        return response.data;
    } catch (error) {
        console.error('Error fetching news:', error);
        throw error;
    }
};

// Noticias destacadas para el Inicio (más nuevas + más visitadas)
const getDestacadas = async (limit = 6) => {
    try {
        const response = await client.get(`/news/destacadas?limit=${limit}`);
        return response.data;
    } catch (error) {
        console.error('Error fetching destacadas:', error);
        throw error;
    }
};

const createNews = async (news) => {
    try {
        const response = await client.post('/news', news);
        return response.data;
    } catch (error) {
        console.error('Error creating news:', error);
        throw error;
    }
};

const updateNews = async (id, news) => {
    try {
        const response = await client.put(`/news/${id}`, news);
        return response.data;
    } catch (error) {
        console.error('Error updating news:', error);
        throw error;
    }
};

const deleteNews = async (id) => {
    try {
        const response = await client.delete(`/news/${id}`);
        return response.data;
    } catch (error) {
        console.error('Error deleting news:', error);
        throw error;
    }
};

// Plantillas de noticias (editor por bloques)
const getPlantillas = async () => {
    try {
        const response = await client.get('/news/plantillas');
        return response.data;
    } catch (error) {
        console.error('Error fetching plantillas:', error);
        throw error;
    }
};

const createPlantilla = async (data) => {
    try {
        const response = await client.post('/news/plantillas', data);
        return response.data;
    } catch (error) {
        console.error('Error creating plantilla:', error);
        throw error;
    }
};

const deletePlantilla = async (id) => {
    try {
        const response = await client.delete(`/news/plantillas/${id}`);
        return response.data;
    } catch (error) {
        console.error('Error deleting plantilla:', error);
        throw error;
    }
};

const updatePlantilla = async (id, data) => {
    try {
        const response = await client.put(`/news/plantillas/${id}`, data);
        return response.data;
    } catch (error) {
        console.error('Error updating plantilla:', error);
        throw error;
    }
};

// Subida de imágenes para los bloques (devuelve { url })
const uploadMedia = async (file) => {
    try {
        const fd = new FormData();
        fd.append('file', file);
        const response = await client.post('/news/upload-media', fd);
        return response.data;
    } catch (error) {
        console.error('Error uploading media:', error);
        throw error;
    }
};

const newsService = {
    getNews,
    getNewsById,
    getDestacadas,
    createNews,
    updateNews,
    deleteNews,
    getPlantillas,
    createPlantilla,
    updatePlantilla,
    deletePlantilla,
    uploadMedia
};

export default newsService;
