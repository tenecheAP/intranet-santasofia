import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import sliderService from '../services/api/slider.service';
import './SliderAdmin.css';
import API_URL from '../config';

function SliderAdmin() {
    const { user, isSuperuser, hasPermission } = useAuth();
    const [slides, setSlides] = useState([]);
    const [loading, setLoading] = useState(true);
    const [editingId, setEditingId] = useState(null);
    const [formData, setFormData] = useState({
        titulo: '',
        link: '',
        es_interno: false,
        contenido: '',
        resumen: '',
        orden: 0,
        activo: true
    });
    const [imageFile, setImageFile] = useState(null);
    const [imageInfo, setImageInfo] = useState(null);

    useEffect(() => {
        fetchSlides();
    }, []);

    const fetchSlides = async () => {
        try {
            const data = await sliderService.getAll();
            setSlides(Array.isArray(data) ? data : []);
        } catch (error) {
            console.error('Error fetching slides:', error);
        } finally {
            setLoading(false);
        }
    };

    const getDefaultTemplate = (title) => {
        return `
<div class="article-content">
  <p class="lead">Escribe aquí la introducción del anuncio ${title || '...'}</p>

  <div class="info-box">
    <strong>Información Importante:</strong> Destacado del anuncio.
  </div>

  <h2>Detalles</h2>
  <p>Contenido principal del anuncio. Puedes añadir párrafos, listas e imágenes.</p>
  
  <ul class="feature-list">
    <li>Punto clave 1</li>
    <li>Punto clave 2</li>
  </ul>

  <h3>Más Información</h3>
  <p>Contacte al área responsable para más detalles.</p>
</div>`.trim();
    };

    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;

        if (name === 'es_interno' && checked && !formData.contenido) {
            setFormData(prev => ({
                ...prev,
                [name]: checked,
                contenido: getDefaultTemplate(prev.titulo)
            }));
        } else {
            setFormData(prev => ({
                ...prev,
                [name]: type === 'checkbox' ? checked : value
            }));
        }
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0] || null;
        setImageFile(file);
        if (imageInfo && imageInfo.url) URL.revokeObjectURL(imageInfo.url);
        if (!file) { setImageInfo(null); return; }

        const url = URL.createObjectURL(file);
        const sizeKB = Math.round(file.size / 1024);
        const img = new Image();
        img.onload = () => {
            const w = img.naturalWidth;
            const h = img.naturalHeight;
            const ratio = w / h;
            const warnings = [];
            if (file.size > 1024 * 1024) {
                warnings.push(`Pesa ${sizeKB} KB (más de 1 MB): puede tardar en cargar. Comprímela a ~400 KB.`);
            } else if (file.size > 400 * 1024) {
                warnings.push(`Pesa ${sizeKB} KB: se recomienda un máximo de 400 KB para máxima fluidez.`);
            }
            if (w < 1280) {
                warnings.push(`Ancho ${w}px: se recomienda al menos 1280px (ideal 1600px) para que se vea nítida.`);
            }
            if (ratio < 1.5 || ratio > 2.0) {
                warnings.push(`Proporción ${w}×${h} (${ratio.toFixed(2)}:1) distinta de 16:9 (~1.78:1): la imagen se recortará para llenar el recuadro.`);
            }
            setImageInfo({ url, sizeKB, width: w, height: h, ratio, warnings });
        };
        img.onerror = () => setImageInfo({ url, sizeKB, width: null, height: null, warnings: ['No se pudo leer la imagen.'] });
        img.src = url;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const data = new FormData();
        Object.keys(formData).forEach(key => {
            data.append(key, formData[key]);
        });
        if (imageFile) {
            data.append('imagen', imageFile);
        }

        try {
            if (editingId) {
                await sliderService.update(editingId, data);
            } else {
                await sliderService.create(data);
            }
            alert(editingId ? 'Anuncio actualizado' : 'Anuncio creado');
            setEditingId(null);
            setFormData({
                titulo: '',
                link: '',
                es_interno: false,
                contenido: '',
                resumen: '',
                orden: 0,
                activo: true
            });
            setImageFile(null);
            setImageInfo(null);
            fetchSlides();
        } catch (error) {
            console.error('Error:', error);
            alert(`Error al guardar: ${error.message}`);
        }
    };

    const handleEdit = (slide) => {
        setEditingId(slide.id);
        setFormData({
            titulo: slide.titulo,
            link: slide.link || '',
            es_interno: slide.es_interno,
            contenido: slide.contenido || '',
            resumen: slide.resumen || '',
            orden: slide.orden,
            activo: slide.activo
        });
    };

    const handleDelete = async (id) => {
        if (!window.confirm('¿Seguro que deseas eliminar este anuncio?')) return;
        try {
            await sliderService.remove(id);
            fetchSlides();
        } catch (error) {
            console.error('Error deleting:', error);
            alert(`Error al eliminar: ${error.message}`);
        }
    };

    const handleCancel = () => {
        setEditingId(null);
        setFormData({
            titulo: '',
            link: '',
            es_interno: false,
            contenido: '',
            resumen: '',
            orden: 0,
            activo: true
        });
        setImageFile(null);
        setImageInfo(null);
    }

    if (!user || (!isSuperuser() && !hasPermission('slider'))) {
        return <div className="access-denied" style={{ textAlign: 'center', padding: '4rem 2rem' }}><h2>Acceso Denegado</h2><p>No tienes permisos para gestionar el slider.</p></div>;
    }

    return (
        <div className="slider-admin">
            <h1>Administración de Slider</h1>

            <form className="admin-form" onSubmit={handleSubmit}>
                <h2>{editingId ? 'Editar Anuncio' : 'Nuevo Anuncio'}</h2>

                <div className="form-group">
                    <label>Título:</label>
                    <input name="titulo" value={formData.titulo} onChange={handleInputChange} required />
                </div>

                <div className="form-group">
                    <label>Imagen del anuncio</label>
                    <div className="slider-img-hint">
                        <strong>📐 Formato y tamaño recomendados</strong>
                        <ul>
                            <li><b>Proporción:</b> 16:9 (ancho × alto), es decir el ancho es ~1.78 veces el alto.</li>
                            <li><b>Tamaño:</b> 1600 × 900 px (ideal). Acepta 1920 × 1080; mínimo 1280 × 720.</li>
                            <li><b>Formato:</b> JPG (fotos) o WebP (mejor compresión). PNG solo si necesita transparencia.</li>
                            <li><b>Peso máximo:</b> 400 KB por imagen (nunca más de 1 MB) para que el carrusel cargue fluido.</li>
                            <li>La imagen se <b>recorta para llenar</b> el recuadro: centra el motivo y evita texto en los bordes (el título y el resumen van sobre una franja oscura abajo).</li>
                        </ul>
                    </div>
                    <input type="file" accept="image/*" onChange={handleFileChange} required={!editingId} />

                    {imageInfo && (
                        <div className="slider-img-preview">
                            <img src={imageInfo.url} alt="Vista previa" />
                            <div className="slider-img-info">
                                {imageInfo.width
                                    ? <span className="medida">{imageInfo.width} × {imageInfo.height} px</span>
                                    : <span className="medida">—</span>}
                                <span className="medida">{imageInfo.sizeKB} KB</span>
                                {imageInfo.warnings.length === 0 ? (
                                    <span className="ok">✓ Tamaño y formato adecuados</span>
                                ) : (
                                    imageInfo.warnings.map((w, i) => <span key={i} className="warn">⚠ {w}</span>)
                                )}
                            </div>
                        </div>
                    )}
                </div>

                <div className="form-group">
                    <label>Resumen (visible en slider):</label>
                    <input name="resumen" value={formData.resumen} onChange={handleInputChange} />
                </div>

                <div className="form-group checkbox-group">
                    <label>
                        <input
                            type="checkbox"
                            name="es_interno"
                            checked={formData.es_interno}
                            onChange={handleInputChange}
                        />
                        ¿Es contenido interno?
                    </label>
                </div>

                {formData.es_interno ? (
                    <div className="form-group">
                        <label>Contenido (HTML permitido):</label>
                        <textarea
                            name="contenido"
                            value={formData.contenido}
                            onChange={handleInputChange}
                            rows="10"
                        />
                    </div>
                ) : (
                    <div className="form-group">
                        <label>Enlace Externo / Documento:</label>
                        <input name="link" value={formData.link} onChange={handleInputChange} placeholder="http://... o /documentos/..." />
                    </div>
                )}

                <div className="form-row">
                    <div className="form-group">
                        <label>Orden:</label>
                        <input type="number" name="orden" value={formData.orden} onChange={handleInputChange} />
                    </div>
                    <div className="form-group checkbox-group">
                        <label>
                            <input type="checkbox" name="activo" checked={formData.activo} onChange={handleInputChange} />
                            Activo
                        </label>
                    </div>
                </div>

                <div className="form-actions">
                    <button type="submit" className="btn-save">{editingId ? 'Actualizar' : 'Crear'}</button>
                    {editingId && <button type="button" className="btn-cancel" onClick={handleCancel}>Cancelar</button>}
                </div>
            </form>

            <div className="slides-list">
                <h2>Anuncios Existentes</h2>
                <table>
                    <thead>
                        <tr>
                            <th>Img</th>
                            <th>Título</th>
                            <th>Orden</th>
                            <th>Estado</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        {slides.map(slide => (
                            <tr key={slide.id}>
                                <td>
                                    <img
                                        src={slide.imagen_url ? (slide.imagen_url.startsWith('http') ? slide.imagen_url : `${API_URL}${slide.imagen_url}`) : ''}
                                        alt="thumb"
                                        className="table-thumb"
                                    />
                                </td>
                                <td>{slide.titulo}</td>
                                <td>{slide.orden}</td>
                                <td>{slide.activo ? 'Activo' : 'Inactivo'}</td>
                                <td>
                                    <button onClick={() => handleEdit(slide)} className="btn-edit">Editar</button>
                                    <button onClick={() => handleDelete(slide.id)} className="btn-delete">Eliminar</button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

export default SliderAdmin;
