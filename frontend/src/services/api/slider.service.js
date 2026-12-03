import client from './client';

const getAll = async () => {
    const response = await client.get('/slider');
    return response.data;
};

const create = async (formData) => {
    const response = await client.post('/slider', formData);
    return response.data;
};

const update = async (id, formData) => {
    const response = await client.put(`/slider/${id}`, formData);
    return response.data;
};

const remove = async (id) => {
    const response = await client.delete(`/slider/${id}`);
    return response.data;
};

export default {
    getAll,
    create,
    update,
    remove
};