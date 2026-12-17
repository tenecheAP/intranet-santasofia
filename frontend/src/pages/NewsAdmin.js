import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import newsService from '../services/api/news.service';
import { useAuth } from '../context/AuthContext';
import './SliderAdmin.css';
import './NewsAdmin.css';
import API_URL from '../config';
import BlockEditor from '../components/blocks/BlockEditor';
import { htmlABloques, bloquesAHtml } from '../components/blocks/convertir';

const formVacio = () => ({
    titulo: '',
    resumen: '',
    autor: '',
    imagen_url: '',
    contenido: '',
    bloques: []
});

const NewsAdmin = () => {
    const { user, isSuperuser, hasPermission } = useAuth();
    const [searchParams] = useSearchParams();
    const [news, setNews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [formData, setFormData] = useState(formVacio());
    const [modo, setModo] = useState('bloques'); // 'bloques' | 'html'
    const [imageFile, setImageFile] = useState(null);
    const [editingId, setEditingId] = useState(null);
    const [plantillas, setPlantillas] = useState([]);
    const editAbierto = useRef(false);

    const cargarPlantillas = useCallback(async () => {
        try {
            const data = await newsService.getPlantillas();
            setPlantillas(Array.isArray(data) ? data : []);
        } catch (error) {
            console.error('Error cargando plantillas:', error);
        }
    }, []);

    const fetchNews = useCallback(async () => {
        try {
            const data = await newsService.getNews();
            const sorted = [...data].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
            setNews(sorted);
        } catch (error) {
            console.error('Error fetching news:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    // Carga una noticia en el formulario. modoInicial: 'bloques' | 'html'
    const abrirNoticia = useCallback((item, modoInicial) => {
        const tieneBloques = Array.isArray(item.bloques) && item.bloques.length > 0;
        setFormData({
            titulo: item.titulo || '',
            resumen: item.resumen || '',
            autor: item.autor || '',
            imagen_url: item.imagen_url || '',
            contenido: item.contenido || '',
            bloques: tieneBloques ? item.bloques : []
        });
        // Noticias ya guardadas: si nunca tuvieron bloques, se abren mostrando su
        // contenido real (HTML) para editarlo sin perder nada.
        setModo(modoInicial || (tieneBloques ? 'bloques' : 'html'));
        setEditingId(item.id);
        setImageFile(null);
        window.scrollTo(0, 0);
    }, []);

    useEffect(() => {
        fetchNews();
        cargarPlantillas();
    }, [fetchNews, cargarPlantillas]);

    // Abrir directamente una noticia si se llega con ?edit=<id> (desde la página pública)
    useEffect(() => {
        const idParam = searchParams.get('edit');
        if (idParam && !editAbierto.current && news.length > 0) {
            const item = news.find(n => String(n.id) === String(idParam));
            if (item) { abrirNoticia(item); editAbierto.current = true; }
        }
    }, [searchParams, news, abrirNoticia]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleFileChange = (e) => {
        setImageFile(e.target.files[0] || null);
    };

    // Cambia entre edición visual (bloques) y HTML, convirtiendo en lo posible.
    const cambiarModo = (nuevo) => {
        if (nuevo === modo) return;
        if (nuevo === 'html') {
            // De bloques a HTML: se vuelca el contenido de los bloques como HTML editable.
            if (formData.bloques.length > 0) {
                setFormData(prev => ({ ...prev, contenido: bloquesAHtml(prev.bloques) }));
            }
        } else {
            // De HTML a bloques (best effort).
            if (formData.bloques.length === 0) {
                setFormData(prev => ({ ...prev, bloques: htmlABloques(prev.contenido || '') }));
            }
        }
        setModo(nuevo);
    };

    const guardarPlantilla = async (nombre, descripcion) => {
        await newsService.createPlantilla({ nombre, descripcion, bloques: JSON.stringify(formData.bloques) });
        await cargarPlantillas();
    };
    const actualizarPlantilla = async (id, nombre, descripcion) => {
        await newsService.updatePlantilla(id, { nombre, descripcion, bloques: JSON.stringify(formData.bloques) });
        await cargarPlantillas();
    };
    const eliminarPlantilla = async (id) => {
        await newsService.deletePlantilla(id);
        await cargarPlantillas();
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.titulo.trim()) { alert('El título es obligatorio.'); return; }
        if (modo === 'html') {
            if (!formData.contenido.trim()) { alert('Escribe el contenido de la noticia.'); return; }
        } else {
            if (!Array.isArray(formData.bloques) || formData.bloques.length === 0) {
                alert('Agrega al menos un bloque de contenido (o usa una plantilla).');
                return;
            }
        }

        const data = new FormData();
        data.append('titulo', formData.titulo);
        data.append('autor', formData.autor || 'Admin');
        data.append('resumen', formData.resumen || '');

        if (modo === 'html') {
            // Se guarda el HTML tal cual y se limpian los bloques (el detalle renderiza el HTML).
            data.append('contenido', formData.contenido);
            data.append('bloques', '[]');
        } else {
            data.append('bloques', JSON.stringify(formData.bloques));
            // Respaldo de contenido en HTML (listado, buscador y compatibilidad)
            data.append('contenido', bloquesAHtml(formData.bloques));
        }

        if (imageFile) {
            data.append('imagen', imageFile);
        } else if (formData.imagen_url) {
            data.append('imagen_url', formData.imagen_url);
        }

        try {
            if (editingId) {
                await newsService.updateNews(editingId, data);
                alert('Noticia actualizada correctamente');
            } else {
                await newsService.createNews(data);
                alert('Noticia creada correctamente');
            }
            handleCancel();
            fetchNews();
        } catch (error) {
            console.error('Error saving news:', error);
            alert('Error al guardar la noticia: ' + (error.message || ''));
        }
    };

    const handleEdit = (item) => abrirNoticia(item);

    const handleDelete = async (id) => {
        if (window.confirm('¿Estás seguro de eliminar esta noticia?')) {
            try {
                await newsService.deleteNews(id);
                if (String(editingId) === String(id)) handleCancel();
                fetchNews();
            } catch (error) {
                console.error('Error deleting news:', error);
            }
        }
    };

    const handleCancel = () => {
        setFormData(formVacio());
        setEditingId(null);
        setImageFile(null);
        setModo('bloques');
    };

    if (!user || (!isSuperuser() && !hasPermission('noticias'))) {
        return <div className="access-denied" style={{ textAlign: 'center', padding: '4rem 2rem' }}><h2>Acceso Denegado</h2><p>No tienes permisos para gestionar noticias.</p></div>;
    }

    return (
        <div className="slider-admin news-admin-container">
            <h1>Gestión de Noticias</h1>

            <form className="admin-form" onSubmit={handleSubmit}>
                <h2>{editingId ? 'Editar Noticia' : 'Nueva Noticia'}</h2>

                <div className="form-group">
                    <label>Título:</label>
                    <input name="titulo" value={formData.titulo} onChange={handleChange} required />
                </div>

                <div className="form-group">
                    <label>Resumen (opcional, se muestra en listados y buscador):</label>
                    <input
                        name="resumen"
                        value={formData.resumen}
                        onChange={handleChange}
                        placeholder="Una frase que resume la noticia"
                    />
                </div>

                <div className="form-group">
                    <label>Imagen principal (Recomendado: 1200x600 px):</label>
                    <input type="file" accept="image/*" onChange={handleFileChange} />
                    <small>Sube un archivo o usa la URL externa de abajo.</small>
                </div>

                <div className="form-group image-url-group">
                    <label>🔗 URL externa de imagen:</label>
                    <input
                        type="url"
                        name="imagen_url"
                        value={formData.imagen_url}
                        onChange={handleChange}
                        placeholder="https://mi-servidor.com/imagenes/noticia.jpg"
                        className="image-url-input"
                    />
                    <small>Pega aquí la URL de la imagen alojada en tu servidor de archivos. Si subes un archivo arriba, este campo se ignora.</small>
                    {formData.imagen_url && !imageFile && (
                        <div className="image-url-preview">
                            <p>Vista previa:</p>
                            <img
                                src={formData.imagen_url}
                                alt="Vista previa"
                                onError={(e) => { e.target.style.display = 'none'; }}
                            />
                        </div>
                    )}
                </div>

                <div className="form-group">
                    <label>Autor:</label>
                    <input name="autor" value={formData.autor} onChange={handleChange} />
                </div>

                <div className="form-group">
                    <div className="news-content-head">
                        <label>Contenido:</label>
                        <div className="editor-mode-toggle">
                            <button
                                type="button"
                                className={modo === 'bloques' ? 'active' : ''}
                                onClick={() => cambiarModo('bloques')}
                            >
                                🧩 Edición visual
                            </button>
                            <button
                                type="button"
                                className={modo === 'html' ? 'active' : ''}
                                onClick={() => cambiarModo('html')}
                            >
                                {'</>'} HTML
                            </button>
                        </div>
                    </div>

                    {editingId && (
                        <p className="news-help">
                            {modo === 'html'
                                ? 'Estás editando el contenido tal como está guardado (HTML). Puedes corregirlo directamente o pulsar "Convertir a edición visual" para trabajarlo con plantillas y bloques.'
                                : 'Contenido en bloques. Usa una plantilla y edita los bloques. Puedes cambiar a HTML en cualquier momento.'}
                        </p>
                    )}
                    {!editingId && (
                        <p className="news-help">
                            Elige una <strong>plantilla</strong> y edita los bloques (título, texto, imagen, cita, tabla…).
                            Puedes guardar tu diseño como plantilla nueva para reutilizarlo.
                        </p>
                    )}

                    {modo === 'html' ? (
                        <>
                            <textarea
                                name="contenido"
                                value={formData.contenido}
                                onChange={handleChange}
                                rows="14"
                                className="news-html-area"
                                placeholder="Pega o edita aquí el HTML de la noticia (ej: <p>Texto…</p>)"
                            />
                            <button
                                type="button"
                                className="btn-convertir"
                                onClick={() => cambiarModo('bloques')}
                            >
                                🔄 Convertir a edición visual (bloques)
                            </button>
                        </>
                    ) : (
                        <BlockEditor
                            bloques={formData.bloques}
                            onChange={(bloques) => setFormData(prev => ({ ...prev, bloques }))}
                            puedeHtml={isSuperuser()}
                            plantillasExtra={plantillas}
                            onGuardarPlantilla={guardarPlantilla}
                            onActualizarPlantilla={actualizarPlantilla}
                            onEliminarPlantilla={eliminarPlantilla}
                            subirImagen={newsService.uploadMedia}
                        />
                    )}
                </div>

                <div className="form-actions">
                    <button type="submit" className="btn-save">
                        {editingId ? 'Actualizar' : 'Crear'}
                    </button>
                    {editingId && (
                        <button type="button" className="btn-cancel" onClick={handleCancel}>
                            Cancelar
                        </button>
                    )}
                </div>
            </form>

            <div className="slides-list">
                <h2>Lista de Noticias</h2>
                {loading ? <p>Cargando…</p> : (
                    <table>
                        <thead>
                            <tr>
                                <th>Img</th>
                                <th>Título</th>
                                <th>Contenido</th>
                                <th>Fecha</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {news.map((item) => {
                                const conBloques = Array.isArray(item.bloques) && item.bloques.length > 0;
                                return (
                                    <tr key={item.id}>
                                        <td>
                                            {item.imagen_url && (
                                                <img
                                                    src={item.imagen_url.startsWith('http') ? item.imagen_url : `${API_URL}${item.imagen_url}`}
                                                    alt="mini"
                                                    className="table-thumb"
                                                />
                                            )}
                                        </td>
                                        <td>{item.titulo}</td>
                                        <td>
                                            <span className={`tipo-badge ${conBloques ? 'vis' : 'html'}`}>
                                                {conBloques ? 'Visual' : 'HTML'}
                                            </span>
                                        </td>
                                        <td>{new Date(item.created_at || item.fecha_publicacion).toLocaleDateString()}</td>
                                        <td>
                                            <button onClick={() => handleEdit(item)} className="btn-edit">Editar</button>
                                            <button onClick={() => handleDelete(item.id)} className="btn-delete">Eliminar</button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
};

export default NewsAdmin;
