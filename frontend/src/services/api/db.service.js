import client from './client';
import API_URL from '../../config';

export const downloadBackup = async () => {
    try {
        // We use window.location.href or a direct link for downloads to handle binary stream properly
        window.open(`${API_URL}/db/backup`, '_blank');
    } catch (error) {
        console.error('Error downloading backup:', error);
        throw error;
    }
};

export const restoreBackup = async (file) => {
    const formData = new FormData();
    formData.append('backup', file);

    const response = await client.post('/db/restore', formData);
    return response.data;
};
