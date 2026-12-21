import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import pagesService from '../services/api/pages.service';
import { useAuth } from '../context/AuthContext';
import { 
    Calendar, 
    Eye, 
    Printer, 
    Share2, 
    FileText, 
    Download, 
    Edit3, 
    ChevronRight, 
    AlertCircle,
    ArrowLeft 
} from 'lucide-react';
import './DynamicPage.css';
import API_URL from '../config';
import BlockRenderer from '../components/blocks/BlockRenderer';

const resolveMediaUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    if (url.startsWith('/uploads')) return `${API_URL}${url}`;
    return url;
};

// Reescribe enlaces relativos /uploads/… DENTRO del HTML del contenido para que
// apunten a la API (API_URL). Sin esto, un href="/uploads/…" cae en el origen del
// frontend y da 404 (la API vive en otro puerto/origen).
const resolveHtmlMedia = (html) => {
    if (!html || !API_URL) return html || '';
    return String(html).replace(/(["'(])\/uploads\//g, `$1${API_URL}/uploads/`);
};

const DynamicPage = ({ defaultSlug, fallbackTitle }) => {
    const params = useParams();
    const slug = defaultSlug || params.slug;

    const { user, isSuperuser, hasPermission } = useAuth();
    const canEdit = user && (isSuperuser() || hasPermission('paginas'));

    const [page, setPage] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (!slug) return;
        const fetchPage = async () => {
            setLoading(true);
            setError(null);
            try {
                const data = await pagesService.getPageBySlug(slug);
                setPage(data);
            } catch (err) {
                console.error('Error al cargar página:', err);
                setError(err.message || 'No se pudo cargar la página');
            } finally {
                setLoading(false);
            }
        };

        fetchPage();
        window.scrollTo(0, 0);
    }, [slug]);

    const handlePrint = () => {
        window.print();
    };

    const handleShare = () => {
        navigator.clipboard.writeText(window.location.href);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
    };

    const getSeccionLabel = (seccion) => {
        const map = {
            'institucional': 'Institucional',
            'procesos': 'Procesos',
            'asistencial': 'Asistencial',
            'administrativo': 'Administrativo',
            'general': 'General'
        };
        return map[seccion] || seccion || 'Información';
    };

    if (loading) {
        return (
            <div className="dynamic-page-container">
                <div className="dynamic-skeleton">
                    <div className="skeleton-breadcrumbs"></div>
                    <div className="skeleton-title"></div>
                    <div className="skeleton-subtitle"></div>
                    <div className="skeleton-content"></div>
                </div>
            </div>
        );
    }

    if (error || !page) {
        return (
            <div className="dynamic-page-container">
                <div className="dynamic-error-box">
                    <AlertCircle size={48} color="#e53e3e" />
                    <h2>{fallbackTitle || 'Página no encontrada'}</h2>
                    <p>La página que intentas consultar no existe o aún no ha sido publicada por el área correspondiente.</p>
                    <Link to="/" className="btn-back-home">
                        <ArrowLeft size={16} /> Volver al Inicio
                    </Link>
                </div>
            </div>
        );
    }

    const adjuntos = Array.isArray(page.adjuntos) 
        ? page.adjuntos 
        : (typeof page.adjuntos === 'string' ? JSON.parse(page.adjuntos || '[]') : []);

    const updatedDate = page.updated_at 
        ? new Date(page.updated_at).toLocaleDateString('es-CO', { year: 'numeric', month: 'long', day: 'numeric' })
        : null;

    return (
        <div className="dynamic-page-container">
            {/* Migas de Pan (Breadcrumbs) */}
            <nav className="dynamic-breadcrumbs" aria-label="Navegación">
                <Link to="/">Inicio</Link>
                <ChevronRight size={14} className="crumb-sep" />
                <span>{getSeccionLabel(page.seccion)}</span>
                <ChevronRight size={14} className="crumb-sep" />
                <span className="current-crumb">{page.titulo}</span>
            </nav>

            {/* Cabecera / Banner */}
            <header className={`dynamic-header ${page.imagen_portada ? 'has-cover' : 'no-cover'}`}>
                {page.imagen_portada && (
                    <div className="dynamic-cover-wrap">
                        <img src={resolveMediaUrl(page.imagen_portada)} alt={page.titulo} className="dynamic-cover-img" />
                        <div className="dynamic-cover-overlay" />
                    </div>
                )}

                <div className="dynamic-header-content">
                    <div className="dynamic-seccion-tag">
                        {getSeccionLabel(page.seccion)}
                    </div>
                    <h1 className="dynamic-title">{page.titulo}</h1>
                    {page.subtitulo && (
                        <p className="dynamic-subtitle">{page.subtitulo}</p>
                    )}

                    {/* Barra de Metadatos y Acciones */}
                    <div className="dynamic-meta-bar">
                        <div className="dynamic-meta-items">
                            {updatedDate && (
                                <span className="meta-item" title="Última actualización">
                                    <Calendar size={14} /> Actualizado: {updatedDate}
                                </span>
                            )}
                            <span className="meta-item" title="Consultas acumuladas">
                                <Eye size={14} /> {page.visitas || 0} visitas
                            </span>
                        </div>

                        <div className="dynamic-meta-actions no-print">
                            {canEdit && (
                                <Link 
                                    to={`/admin/paginas?edit=${page.id}`} 
                                    className="btn-meta-action edit-action"
                                    title="Editar esta página como administrador"
                                >
                                    <Edit3 size={15} /> <span>Editar Contenido</span>
                                </Link>
                            )}

                            <button onClick={handleShare} className="btn-meta-action" title="Copiar enlace directo">
                                <Share2 size={15} /> <span>{copied ? '¡Copiado!' : 'Compartir'}</span>
                            </button>

                            <button onClick={handlePrint} className="btn-meta-action" title="Imprimir página">
                                <Printer size={15} /> <span>Imprimir</span>
                            </button>
                        </div>
                    </div>
                </div>
            </header>

            {/* Cuerpo de Contenido */}
            <article className="dynamic-body">
                {Array.isArray(page.bloques) && page.bloques.length > 0 ? (
                    <BlockRenderer bloques={page.bloques} />
                ) : (
                    <div
                        className="dynamic-rich-text"
                        dangerouslySetInnerHTML={{ __html: resolveHtmlMedia(page.contenido) }}
                    />
                )}

                {/* Sección de Documentos Adjuntos y Descargables */}
                {adjuntos && adjuntos.length > 0 && (
                    <section className="dynamic-attachments-box no-print">
                        <div className="attachments-header">
                            <FileText size={20} color="#0056b3" />
                            <h3>Documentos y Recursos Relacionados ({adjuntos.length})</h3>
                        </div>
                        <p className="attachments-desc">
                            Descarga los formatos, manuales y directrices oficiales vinculados a este proceso:
                        </p>
                        <div className="attachments-grid">
                            {adjuntos.map((doc, idx) => (
                                <a 
                                    key={idx}
                                    href={resolveMediaUrl(doc.url)} 
                                    target="_blank" 
                                    rel="noopener noreferrer" 
                                    className="attachment-card"
                                    download={doc.nombre}
                                >
                                    <div className="attachment-icon">
                                        <FileText size={24} />
                                    </div>
                                    <div className="attachment-info">
                                        <span className="attachment-name">{doc.nombre || 'Documento adjunto'}</span>
                                        {doc.peso && <span className="attachment-size">{doc.peso}</span>}
                                    </div>
                                    <div className="attachment-btn">
                                        <Download size={18} />
                                    </div>
                                </a>
                            ))}
                        </div>
                    </section>
                )}
            </article>
        </div>
    );
};

export default DynamicPage;

