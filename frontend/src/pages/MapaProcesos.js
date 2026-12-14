import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import mapaService from '../services/api/mapa.service';
import {
    Settings, Image as ImageIcon, FileText, Upload, X, CheckCircle,
    AlertTriangle, Loader, ZoomIn, Download, ExternalLink
} from 'lucide-react';
import './MapaProcesos.css';
import API_URL from '../config';

function resolveAssetUrl(pathOrUrl) {
    if (!pathOrUrl) return '';
    if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) {
        return pathOrUrl;
    }
    return `${API_URL}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`;
}

function MapaProcesos() {
    const { user, isSuperuser, hasPermission } = useAuth();
    const canEdit = user && (isSuperuser() || (hasPermission && hasPermission('mapa')));

    const [mapa, setMapa] = useState({
        titulo: 'Mapa de Procesos',
        subtitulo: 'Visualización de nuestros procesos.',
        titulo_mapa: 'Mapa Interactivo',
        descripcion_mapa: 'Navega por los procesos Estratégicos, Misionales, de Apoyo y de Evaluación.',
        imagen_url: '/uploads/documents/Mapa-de-procesos%202019.jpg',
        titulo_pdf: 'Caracterización de Procesos',
        descripcion_pdf: 'Documentos detallados con las entradas, salidas y actividades de cada proceso.',
        pdf_url: '/uploads/documents/mapa%20de%20procesos-DIC-2019.pdf'
    });
    const [loading, setLoading] = useState(true);
    const [showMap, setShowMap] = useState(false);
    const [imgError, setImgError] = useState(false);

    // Admin modal state
    const [showAdminModal, setShowAdminModal] = useState(false);
    const [form, setForm] = useState({});
    const [imagenFile, setImagenFile] = useState(null);
    const [imagenPreview, setImagenPreview] = useState('');
    const [pdfFile, setPdfFile] = useState(null);
    const [saving, setSaving] = useState(false);
    const [toast, setToast] = useState(null);

    const showToast = (msg, type = 'success') => {
        setToast({ msg, type });
        setTimeout(() => setToast(null), 3500);
    };

    const loadMapa = useCallback(async () => {
        setLoading(true);
        try {
            const data = await mapaService.getMapa();
            if (data) setMapa(data);
        } catch (err) {
            console.error('Error al cargar mapa de procesos:', err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadMapa();
    }, [loadMapa]);

    // Cerrar el visor ampliado con la tecla Escape
    useEffect(() => {
        if (!showMap) return;
        const onKey = (e) => { if (e.key === 'Escape') setShowMap(false); };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [showMap]);

    const openAdminModal = () => {
        setForm({
            titulo: mapa.titulo || 'Mapa de Procesos',
            subtitulo: mapa.subtitulo || '',
            titulo_mapa: mapa.titulo_mapa || 'Mapa Interactivo',
            descripcion_mapa: mapa.descripcion_mapa || '',
            titulo_pdf: mapa.titulo_pdf || 'Caracterización de Procesos',
            descripcion_pdf: mapa.descripcion_pdf || ''
        });
        setImagenFile(null);
        setImagenPreview(resolveAssetUrl(mapa.imagen_url));
        setPdfFile(null);
        setShowAdminModal(true);
    };

    const handleImageSelect = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        setImagenFile(file);
        const reader = new FileReader();
        reader.onload = (ev) => setImagenPreview(ev.target.result);
        reader.readAsDataURL(file);
    };

    const handlePdfSelect = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        setPdfFile(file);
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const fd = new FormData();
            fd.append('titulo', form.titulo);
            fd.append('subtitulo', form.subtitulo);
            fd.append('titulo_mapa', form.titulo_mapa);
            fd.append('descripcion_mapa', form.descripcion_mapa);
            fd.append('titulo_pdf', form.titulo_pdf);
            fd.append('descripcion_pdf', form.descripcion_pdf);
            if (imagenFile) fd.append('imagen', imagenFile);
            if (pdfFile) fd.append('pdf', pdfFile);

            const updated = await mapaService.updateMapa(fd);
            setMapa(updated);
            setShowAdminModal(false);
            showToast('Mapa de Procesos actualizado correctamente.');
        } catch (err) {
            showToast(err?.response?.data?.error || 'Error al actualizar el Mapa de Procesos.', 'error');
        } finally {
            setSaving(false);
        }
    };

    const MAPA_IMAGEN_SRC = resolveAssetUrl(mapa.imagen_url);
    const MAPA_PDF_SRC = resolveAssetUrl(mapa.pdf_url);
    const tieneImagen = !!MAPA_IMAGEN_SRC && !imgError;

    return (
        <div className="mapa-page">
            {toast && (
                <div className={`mapa-toast ${toast.type}`}>
                    {toast.type === 'success' ? <CheckCircle size={18} /> : <AlertTriangle size={18} />}
                    {toast.msg}
                </div>
            )}

            {/* Encabezado */}
            <header className="mapa-hero">
                <div className="mapa-hero-text">
                    <h1>{mapa.titulo}</h1>
                    <p>{mapa.subtitulo}</p>
                </div>
                {canEdit && (
                    <button className="btn-mapa-admin" onClick={openAdminModal}>
                        <Settings size={17} /> Configurar Mapa y PDF
                    </button>
                )}
            </header>

            {loading ? (
                <div className="mapa-loading">
                    <Loader size={28} className="mapa-spin" /> Cargando mapa de procesos…
                </div>
            ) : (
                <>
                    {/* Visor del mapa (imagen grande en la página) */}
                    <section className="mapa-viewer-card">
                        <div className="mapa-viewer-head">
                            <div className="mapa-viewer-title">
                                <span className="mapa-viewer-badge"><ImageIcon size={16} /></span>
                                <h3>{mapa.titulo_mapa}</h3>
                            </div>
                            <div className="mapa-viewer-actions">
                                {tieneImagen && (
                                    <button className="btn-mapa-ghost" onClick={() => setShowMap(true)}>
                                        <ZoomIn size={16} /> Ampliar
                                    </button>
                                )}
                                {MAPA_PDF_SRC && (
                                    <a
                                        className="btn-mapa-ghost"
                                        href={MAPA_PDF_SRC}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        <ExternalLink size={16} /> Ver PDF
                                    </a>
                                )}
                            </div>
                        </div>
                        {mapa.descripcion_mapa && (
                            <p className="mapa-viewer-desc">{mapa.descripcion_mapa}</p>
                        )}

                        {tieneImagen ? (
                            <button
                                type="button"
                                className="mapa-image-frame"
                                onClick={() => setShowMap(true)}
                                title="Clic para ampliar"
                            >
                                <img
                                    src={MAPA_IMAGEN_SRC}
                                    alt={mapa.titulo_mapa || 'Mapa de Procesos'}
                                    onError={() => setImgError(true)}
                                />
                                <span className="mapa-image-zoom-hint">
                                    <ZoomIn size={15} /> Clic para ampliar
                                </span>
                            </button>
                        ) : (
                            <div className="mapa-image-empty">
                                <ImageIcon size={40} />
                                <p>No hay imagen del mapa configurada.</p>
                                {canEdit && (
                                    <button className="btn-mapa-ghost" onClick={openAdminModal}>
                                        <Upload size={16} /> Subir imagen
                                    </button>
                                )}
                            </div>
                        )}
                    </section>

                    {/* Tarjeta de caracterización (PDF) */}
                    <section className="mapa-pdf-card">
                        <div className="mapa-pdf-icon"><FileText size={26} /></div>
                        <div className="mapa-pdf-body">
                            <h3>{mapa.titulo_pdf}</h3>
                            <p>{mapa.descripcion_pdf}</p>
                        </div>
                        <div className="mapa-pdf-action">
                            {MAPA_PDF_SRC ? (
                                <a
                                    className="btn-mapa-primary"
                                    href={MAPA_PDF_SRC}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    download
                                >
                                    <Download size={16} /> Descargar PDF
                                </a>
                            ) : (
                                <span className="mapa-muted">Sin archivo PDF configurado</span>
                            )}
                        </div>
                    </section>
                </>
            )}

            {/* Visor ampliado (lightbox) */}
            {showMap && (
                <div className="modal-overlay mapa-lightbox" onClick={() => setShowMap(false)}>
                    <button className="close-btn" onClick={() => setShowMap(false)} aria-label="Cerrar">&times;</button>
                    <div className="mapa-lightbox-inner" onClick={e => e.stopPropagation()}>
                        <img
                            src={MAPA_IMAGEN_SRC}
                            alt={mapa.titulo_mapa || 'Mapa de Procesos'}
                            onError={() => setImgError(true)}
                        />
                        {MAPA_PDF_SRC && (
                            <a
                                className="mapa-lightbox-download"
                                href={MAPA_PDF_SRC}
                                target="_blank"
                                rel="noopener noreferrer"
                                download
                            >
                                <Download size={15} /> Descargar caracterización (PDF)
                            </a>
                        )}
                    </div>
                </div>
            )}

            {/* Modal Administrativo */}
            {showAdminModal && (
                <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) setShowAdminModal(false); }}>
                    <div className="mapa-admin-modal" onClick={e => e.stopPropagation()}>
                        <div className="mapa-admin-header">
                            <h2><Settings size={20} /> Configurar Mapa de Procesos</h2>
                            <button className="mapa-close-icon" onClick={() => setShowAdminModal(false)}>
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleSave}>
                            <div className="mapa-admin-body">
                                <div className="mapa-form-row">
                                    <div className="mapa-form-group">
                                        <label>Título principal</label>
                                        <input
                                            type="text"
                                            value={form.titulo || ''}
                                            onChange={e => setForm(f => ({ ...f, titulo: e.target.value }))}
                                            required
                                        />
                                    </div>
                                    <div className="mapa-form-group">
                                        <label>Subtítulo</label>
                                        <input
                                            type="text"
                                            value={form.subtitulo || ''}
                                            onChange={e => setForm(f => ({ ...f, subtitulo: e.target.value }))}
                                        />
                                    </div>
                                </div>

                                <div className="mapa-section-box">
                                    <h4><ImageIcon size={16} /> Tarjeta 1: Imagen del Mapa</h4>
                                    <div className="mapa-form-group">
                                        <label>Título tarjeta</label>
                                        <input
                                            type="text"
                                            value={form.titulo_mapa || ''}
                                            onChange={e => setForm(f => ({ ...f, titulo_mapa: e.target.value }))}
                                            required
                                        />
                                    </div>
                                    <div className="mapa-form-group">
                                        <label>Descripción</label>
                                        <textarea
                                            rows={2}
                                            value={form.descripcion_mapa || ''}
                                            onChange={e => setForm(f => ({ ...f, descripcion_mapa: e.target.value }))}
                                        />
                                    </div>
                                    <div className="mapa-form-group">
                                        <label>Subir nueva imagen (JPG, PNG, WebP)</label>
                                        <label className="mapa-upload-box">
                                            <Upload size={16} />
                                            <span>{imagenFile ? imagenFile.name : 'Seleccionar nueva imagen del mapa (opcional)'}</span>
                                            <input type="file" accept="image/*" onChange={handleImageSelect} />
                                        </label>
                                        {imagenPreview && (
                                            <div className="mapa-img-preview">
                                                <img src={imagenPreview} alt="Vista previa del mapa" />
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="mapa-section-box">
                                    <h4><FileText size={16} /> Tarjeta 2: Caracterización PDF</h4>
                                    <div className="mapa-form-group">
                                        <label>Título tarjeta</label>
                                        <input
                                            type="text"
                                            value={form.titulo_pdf || ''}
                                            onChange={e => setForm(f => ({ ...f, titulo_pdf: e.target.value }))}
                                            required
                                        />
                                    </div>
                                    <div className="mapa-form-group">
                                        <label>Descripción</label>
                                        <textarea
                                            rows={2}
                                            value={form.descripcion_pdf || ''}
                                            onChange={e => setForm(f => ({ ...f, descripcion_pdf: e.target.value }))}
                                        />
                                    </div>
                                    <div className="mapa-form-group">
                                        <label>Subir nuevo PDF</label>
                                        <label className="mapa-upload-box">
                                            <Upload size={16} />
                                            <span>{pdfFile ? pdfFile.name : 'Seleccionar nuevo archivo PDF (opcional)'}</span>
                                            <input type="file" accept=".pdf,application/pdf" onChange={handlePdfSelect} />
                                        </label>
                                        {mapa.pdf_url && !pdfFile && (
                                            <small style={{ color: '#546e9a' }}>Archivo actual: {mapa.pdf_url}</small>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="mapa-admin-footer">
                                <button type="button" className="btn-mapa-cancel" onClick={() => setShowAdminModal(false)}>
                                    Cancelar
                                </button>
                                <button type="submit" className="btn-mapa-save" disabled={saving}>
                                    {saving ? 'Guardando...' : 'Guardar Cambios'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default MapaProcesos;
