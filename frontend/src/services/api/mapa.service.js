import client from './client';

export const getMapa = async () => {
    const response = await client.get('/mapa');
    return response.data;
};

export const updateMapa = async (formData) => {
    const response = await client.put('/mapa', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
};

const mapaService = { getMapa, updateMapa };
export default mapaService;

