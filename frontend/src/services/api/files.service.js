import client from './client';

const enc = (s) => encodeURIComponent(s || '');

const listar = (ruta = '') => client.get(`/files/list?ruta=${enc(ruta)}`);
const arbol = () => client.get('/files/arbol');
const buscar = (q) => client.get(`/files/buscar?q=${enc(q)}`);
const referencias = (ruta) => client.get(`/files/referencias?ruta=${enc(ruta)}`);

const crearCarpeta = (ruta, nombre) => client.post('/files/carpeta', { ruta, nombre });

const subir = (ruta, file) => {
    const fd = new FormData();
    fd.append('archivo', file);
    fd.append('ruta', ruta || '');
    return client.post('/files/subir', fd);
};

const reemplazar = (ruta, file) => {
    const fd = new FormData();
    fd.append('archivo', file);
    fd.append('ruta', ruta);
    return client.put('/files/reemplazar', fd);
};

const renombrar = (ruta, nuevoNombre) => client.put('/files/renombrar', { ruta, nuevoNombre });

const eliminar = (ruta, forzar = false) =>
    client.delete(`/files/eliminar?ruta=${enc(ruta)}${forzar ? '&forzar=1' : ''}`);

const filesService = {
    listar,
    arbol,
    buscar,
    referencias,
    crearCarpeta,
    subir,
    reemplazar,
    renombrar,
    eliminar
};

export default filesService;
