import client from './client';

export const getAllDirectory = async (params = {}) => {
    const query = new URLSearchParams();
    if (params.area) query.append('area', params.area);
    if (params.q)    query.append('q', params.q);
    const qs = query.toString() ? `?${query.toString()}` : '';
    const response = await client.get(`/directory${qs}`);
    return response.data;
};

export const getAreas = async () => {
    const response = await client.get('/directory/areas');
    return response.data;
};

export const createEntry = async (data) => {
    const response = await client.post('/directory', data);
    return response.data;
};

export const updateEntry = async (id, data) => {
    const response = await client.put(`/directory/${id}`, data);
    return response.data;
};

export const deleteEntry = async (id) => {
    const response = await client.delete(`/directory/${id}`);
    return response.data;
};

const directoryService = { getAllDirectory, getAreas, createEntry, updateEntry, deleteEntry };
export default directoryService;
