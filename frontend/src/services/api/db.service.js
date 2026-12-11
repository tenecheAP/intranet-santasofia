import client from './client';
import API_URL from '../../config';

export const downloadBackup = async () => {
    // El endpoint /db/backup ahora exige token (superusuario): descargamos con
    // fetch + header Authorization y forzamos la descarga del blob.
    const token = localStorage.getItem('token');
    const res = await fetch(`${API_URL}/db/backup`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
        let msg = `Error ${res.status}`;
        try { const j = await res.json(); msg = j.error || msg; } catch (e) { /* respuesta no JSON */ }
        throw new Error(msg);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const stamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `intranet_backup_${stamp}.sql`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
};

export const restoreBackup = async (file) => {
    const formData = new FormData();
    formData.append('backup', file);

    const response = await client.post('/db/restore', formData);
    return response.data;
};
