import client from './client';

/**
 * Búsqueda global unificada
 * @param {string} q - Término de búsqueda
 * @param {number} limit - Máximo por fuente (default 5)
 */
export const globalSearch = async (q, limit = 5) => {
    const params = new URLSearchParams({ q, limit });
    const response = await client.get(`/search?${params.toString()}`);
    return response.data;
};

const searchService = { globalSearch };
export default searchService;

