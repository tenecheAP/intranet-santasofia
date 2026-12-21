import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import pagesService from '../services/api/pages.service';
import seccionesService from '../services/api/secciones.service';
import {
    FileText, Plus, Edit, Trash2, Eye, EyeOff, ExternalLink,
    X, AlertTriangle, CheckCircle, Loader, Image, Paperclip,
    Star, LayoutDashboard, RefreshCw
} from 'lucide-react';
import './PagesAdmin.css';
import API_URL from '../config';
import BlockEditor from '../components/blocks/BlockEditor';
import { htmlABloques, bloquesAHtml } from '../components/blocks/convertir';

/* ============================================================
   Constantes
   ============================================================ */
const SECCIONES = [
    { id: '', label: 'Todas las secciones' },
    { id: 'institucional', label: 'Institucional' },
    { id: 'procesos', label: 'Procesos' },
    { id: 'asistencial', label: 'Asistencial' },
    { id: 'administrativo', label: 'Administrativo' },
    { id: 'general', label: 'General' },
];

/* ============================================================
   Slugify helper
   ============================================================ */
function slugify(text) {
    return text
        .toString()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .slice(0, 80);
}

/* ============================================================
   Rich Text Toolbar
   ============================================================ */
const TOOLBAR_ACTIONS = [
    { cmd: 'bold',          label: 'B',   style: { fontWeight: 'bold' } },
    { cmd: 'italic',        label: 'I',   style: { fontStyle: 'italic' } },
    { cmd: 'underline',     label: 'U',   style: { textDecoration: 'underline' } },
    { sep: true },
    { cmd: 'formatBlock',   label: 'H2',  value: 'h2' },
    { cmd: 'formatBlock',   label: 'H3',  value: 'h3' },
    { cmd: 'formatBlock',   label: 'P',   value: 'p' },
    { sep: true },
    { cmd: 'insertUnorderedList', label: '• Lista' },
    { cmd: 'insertOrderedList',   label: '1. Lista' },
    { cmd: 'formatBlock',   label: 'Cita', value: 'blockquote' },
    { sep: true },
    { cmd: 'createLink',    label: 'Link' },
    { cmd: 'insertTable',   label: 'Tabla' },
    { sep: true },
    { cmd: 'removeFormat',  label: 'Limpiar' },
];

const PLANTILLA_BASE_HTML = `<h2>Título Principal de la Sección</h2>
<p>Párrafo introductorio explicando el objetivo del área, servicio o lineamiento institucional.</p>
<blockquote><strong>Nota Importante:</strong> Mensaje destacado, lineamiento obligatorio o información de contacto clave.</blockquote>
<h3>Aspectos Clave</h3>
<ul>
  <li><strong>Primer punto:</strong> Descripción breve.</li>
  <li><strong>Segundo punto:</strong> Descripción breve.</li>
</ul>
<h3>Tabla de Referencia / Documentos</h3>
<table>
  <thead>
    <tr>
      <th>Documento / Recurso</th>
      <th>Descripción</th>
      <th>Enlace</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Nombre del recurso</td>
      <td>Breve explicación</td>
      <td><a href="https://" target="_blank" rel="noopener noreferrer">Consultar</a></td>
    </tr>
  </tbody>
</table>`;

function RichEditor({ value, onChange }) {
    const editorRef = useRef(null);
    const isInternalChange = useRef(false);
    const [htmlMode, setHtmlMode] = useState(false);

    // Sync external value → editor only on first mount, external reset, or switching back from HTML mode
    useEffect(() => {
        if (!htmlMode && editorRef.current && !isInternalChange.current) {
            if (editorRef.current.innerHTML !== value) {
                editorRef.current.innerHTML = value || '';
            }
        }
        isInternalChange.current = false;
    }, [value, htmlMode]);

    const handleInput = () => {
        if (!editorRef.current) return;
        isInternalChange.current = true;
        onChange(editorRef.current.innerHTML);
    };

    const exec = (cmd, val) => {
        if (htmlMode) return;
        if (cmd === 'createLink') {
            const url = prompt('URL del enlace:', 'https://');
            if (url) document.execCommand(cmd, false, url);
        } else if (cmd === 'insertTable') {
            const rows = parseInt(prompt('Número de filas:', '3') || '3');
            const cols = parseInt(prompt('Número de columnas:', '3') || '3');
            if (rows > 0 && cols > 0) {
                let html = '<table><tbody>';
                for (let r = 0; r < rows; r++) {
                    html += '<tr>';
                    for (let c = 0; c < cols; c++) {
                        html += r === 0 ? '<th>Encabezado</th>' : '<td>Celda</td>';
                    }
                    html += '</tr>';
                }
                html += '</tbody></table>';
                document.execCommand('insertHTML', false, html);
            }
        } else {
            document.execCommand(cmd, false, val || null);
        }
        editorRef.current.focus();
        isInternalChange.current = true;
        onChange(editorRef.current.innerHTML);
    };

    return (
        <div>
            <div className="rich-editor-toolbar">
                {TOOLBAR_ACTIONS.map((action, i) =>
                    action.sep
                        ? <div key={i} className="toolbar-sep" />
                        : (
                            <button
                                key={i}
                                type="button"
                                disabled={htmlMode}
                                style={{ ...(action.style || {}), opacity: htmlMode ? 0.45 : 1 }}
                                title={action.label}
                                onMouseDown={e => { e.preventDefault(); exec(action.cmd, action.value); }}
                            >
                                {action.label}
                            </button>
                        )
                )}
                <div className="toolbar-sep" />
                <button
                    type="button"
                    title="Insertar plantilla institucional base"
                    onClick={() => {
                        if (value && value.trim() && value !== '<br>') {
                            if (!window.confirm('¿Reemplazar el contenido actual con la plantilla base?')) return;
                        }
                        isInternalChange.current = false;
                        onChange(PLANTILLA_BASE_HTML);
                    }}
                >
                    📋 Plantilla
                </button>
                <button
                    type="button"
                    className={htmlMode ? 'active' : ''}
                    title="Alternar vista de código HTML para pegar plantillas"
                    onClick={() => setHtmlMode(prev => !prev)}
                >
                    {'</> HTML'}
                </button>
            </div>
            {htmlMode ? (
                <textarea
                    className="rich-editor-area"
                    value={value || ''}
                    onChange={e => onChange(e.target.value)}
                    placeholder="Pega aquí tu plantilla HTML (ej: <h2>Título</h2><p>...</p>)"
                    style={{
                        width: '100%',
                        boxSizing: 'border-box',
                        fontFamily: "'Consolas', 'Courier New', monospace",
                        fontSize: '0.85rem',
                        minHeight: 260,
                        resize: 'vertical'
                    }}
                />
            ) : (
                <div
                    ref={editorRef}
                    className="rich-editor-area"
                    contentEditable
                    suppressContentEditableWarning
                    onInput={handleInput}
                    onBlur={handleInput}
                    spellCheck={false}
                />
            )}
        </div>
    );
}

/* ============================================================
   Form default
   ============================================================ */
const defaultForm = () => ({
    titulo: '',
    slug: '',
    subtitulo: '',
    seccion: 'general',
    contenido: '',
    publicado: true,
    destacado: false,
    orden: 0,
    bloques: [],
    modo: 'visual',
    // file refs (not stored in form state directly)
});

/* ============================================================
   Main Component
   ============================================================ */
export default function PagesAdmin() {
    const { isSuperuser, hasPermission } = useAuth();
    const [searchParams, setSearchParams] = useSearchParams();
    const navigate = useNavigate();

    // ---- Data state ----
    const [pages, setPages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // ---- Filter state ----
    const [filterSeccion, setFilterSeccion] = useState('');
    const [filterStatus, setFilterStatus] = useState('');
    const [filterSearch, setFilterSearch] = useState('');
    const [sortBy, setSortBy] = useState('default');
    // Secciones disponibles (desde la BD; respaldo a la lista fija)
    const [seccionesOpciones, setSeccionesOpciones] = useState(SECCIONES);

    // ---- Modal state ----
    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(defaultForm());
    const [coverFile, setCoverFile] = useState(null);
    const [coverPreview, setCoverPreview] = useState(null);
    const [existingAttachments, setExistingAttachments] = useState([]);
    const [attachFiles, setAttachFiles] = useState([]);
    const [submitting, setSubmitting] = useState(false);
    const [formError, setFormError] = useState(null);

    // ---- Delete confirm ----
    const [confirmDelete, setConfirmDelete] = useState(null); // { id, titulo }

    // ---- Toast ----
    const [toast, setToast] = useState(null);

    const showToast = (msg, type = 'success') => {
        setToast({ msg, type });
        setTimeout(() => setToast(null), 3500);
    };

    // Carga las secciones del menú desde la BD para el filtro y el formulario.
    useEffect(() => {
        seccionesService.getMenu()
            .then((data) => {
                if (Array.isArray(data) && data.length > 0) {
                    setSeccionesOpciones([
                        { id: '', label: 'Todas las secciones' },
                        ...data.map((s) => ({ id: s.slug, label: s.nombre })),
                    ]);
                }
            })
            .catch(() => {});
    }, []);

    // ---- Load pages ----
    const loadPages = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await pagesService.getAllAdminPages();
            setPages(data.pages || data || []);
        } catch (err) {
            const serverMsg = err?.response?.data?.error || err?.message;
            if (err?.status === 401 || err?.status === 403) {
                setError(serverMsg || 'Tu sesión expiró o no tiene permisos. Cierra sesión e inicia sesión nuevamente.');
            } else {
                setError(serverMsg || 'No se pudieron cargar las páginas. Verifica tu sesión.');
            }
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { loadPages(); }, [loadPages]);

    // Abre DIRECTAMENTE la página indicada en ?edit=<id> (botón "Editar Contenido" de la
    // página pública). Va antes del guard de permisos para respetar el orden de hooks;
    // el propio efecto comprueba el permiso.
    const editFromUrlRef = useRef(false);
    useEffect(() => {
        if (!(isSuperuser() || hasPermission('paginas'))) return;
        const editId = searchParams.get('edit');
        if (!editId || editFromUrlRef.current || !pages.length) return;
        const page = pages.find(p => String(p.id) === editId);
        if (!page) return;
        editFromUrlRef.current = true;
        openEdit(page);
        setSearchParams({}, { replace: true });
    }, [pages, searchParams, setSearchParams]); // eslint-disable-line react-hooks/exhaustive-deps

    // ---- Guard ----
    if (!isSuperuser() && !hasPermission('paginas')) {
        return (
            <div style={{ padding: 40, textAlign: 'center', color: '#c0392b' }}>
                <AlertTriangle size={48} />
                <h2>Acceso denegado</h2>
                <p>No tienes permisos para gestionar páginas.</p>
            </div>
        );
    }

    /* ===========================================================
       Filtered & sorted pages
       =========================================================== */
    const formatDateTime = (iso) => {
        if (!iso) return '—';
        const d = new Date(iso);
        if (Number.isNaN(d.getTime())) return '—';
        return d.toLocaleDateString('es-CO', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const hasActiveFilters = Boolean(
        filterSeccion ||
        filterStatus ||
        filterSearch ||
        sortBy !== 'default'
    );

    const clearFilters = () => {
        setFilterSeccion('');
        setFilterStatus('');
        setFilterSearch('');
        setSortBy('default');
    };

    const toggleColumnSort = (col) => {
        const descKey = `${col}_desc`;
        const ascKey = `${col}_asc`;
        if (sortBy === descKey) setSortBy(ascKey);
        else if (sortBy === ascKey) setSortBy('default');
        else setSortBy(descKey);
    };

    const renderSortArrow = (col) => {
        if (sortBy === `${col}_desc`) return <span className="sort-arrow active" title="Mayor a menor (más reciente)">▼</span>;
        if (sortBy === `${col}_asc`)  return <span className="sort-arrow active" title="Menor a mayor (más antigua)">▲</span>;
        return <span className="sort-arrow" title="Ordenar">⇅</span>;
    };

    const filteredPages = pages
        .filter(p => {
            if (filterSeccion && p.seccion !== filterSeccion) return false;
            if (filterStatus === 'publicado' && !p.publicado) return false;
            if (filterStatus === 'borrador' && p.publicado) return false;
            if (filterSearch) {
                const q = filterSearch.toLowerCase();
                if (!p.titulo.toLowerCase().includes(q) && !p.slug.toLowerCase().includes(q)) return false;
            }
            return true;
        })
        .sort((a, b) => {
            if (sortBy === 'titulo_desc')  return (b.titulo || '').localeCompare(a.titulo || '', 'es', { sensitivity: 'base' });
            if (sortBy === 'titulo_asc')   return (a.titulo || '').localeCompare(b.titulo || '', 'es', { sensitivity: 'base' });
            if (sortBy === 'created_desc') return new Date(b.created_at || 0) - new Date(a.created_at || 0);
            if (sortBy === 'created_asc')  return new Date(a.created_at || 0) - new Date(b.created_at || 0);
            if (sortBy === 'updated_desc') return new Date(b.updated_at || 0) - new Date(a.updated_at || 0);
            if (sortBy === 'updated_asc')  return new Date(a.updated_at || 0) - new Date(b.updated_at || 0);
            if (sortBy === 'visitas_desc') return (b.visitas || 0) - (a.visitas || 0);
            if (sortBy === 'visitas_asc')  return (a.visitas || 0) - (b.visitas || 0);
            return 0;
        });

    const publishedCount = pages.filter(p => p.publicado).length;
    const draftCount = pages.length - publishedCount;

    /* ===========================================================
       Open create modal
       =========================================================== */
    const openCreate = () => {
        setEditingId(null);
        setForm(defaultForm());
        setCoverFile(null);
        setCoverPreview(null);
        setExistingAttachments([]);
        setAttachFiles([]);
        setFormError(null);
        setShowModal(true);
    };

    /* ===========================================================
       Open edit modal
       =========================================================== */
    const openEdit = (page) => {
        setEditingId(page.id);
        const bloques = Array.isArray(page.bloques) ? page.bloques : [];
        setForm({
            titulo: page.titulo || '',
            slug: page.slug || '',
            subtitulo: page.subtitulo || '',
            seccion: page.seccion || 'general',
            contenido: page.contenido || '',
            publicado: !!page.publicado,
            destacado: !!page.destacado,
            orden: page.orden || 0,
            bloques,
            modo: bloques.length > 0 ? 'visual' : 'html',
        });
        // Show existing cover
        if (page.imagen_portada) {
            setCoverPreview(page.imagen_portada.startsWith('http') ? page.imagen_portada : `${API_URL}${page.imagen_portada}`);
        } else {
            setCoverPreview(null);
        }
        setCoverFile(null);
        let parsedAdj = [];
        if (Array.isArray(page.adjuntos)) parsedAdj = page.adjuntos;
        else if (typeof page.adjuntos === 'string') {
            try { parsedAdj = JSON.parse(page.adjuntos || '[]'); } catch { parsedAdj = []; }
        }
        setExistingAttachments(parsedAdj);
        setAttachFiles([]);
        setFormError(null);
        setShowModal(true);
    };

    /* ===========================================================
       Handle form field change
       =========================================================== */
    const handleField = (field, value) => {
        setForm(prev => {
            const next = { ...prev, [field]: value };
            // Auto-slugify from title if creating new
            if (field === 'titulo' && !editingId) {
                next.slug = slugify(value);
            }
            return next;
        });
    };

    /* ===========================================================
       Handle cover image
       =========================================================== */
    const handleCover = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        setCoverFile(file);
        const reader = new FileReader();
        reader.onload = ev => setCoverPreview(ev.target.result);
        reader.readAsDataURL(file);
    };

    /* ===========================================================
       Handle attachments
       =========================================================== */
    const handleAttachments = (e) => {
        const files = Array.from(e.target.files);
        setAttachFiles(prev => [...prev, ...files]);
    };

    const removeAttach = (idx) => {
        setAttachFiles(prev => prev.filter((_, i) => i !== idx));
    };

    const removeExistingAttach = (idx) => {
        setExistingAttachments(prev => prev.filter((_, i) => i !== idx));
    };

    /* ===========================================================
       Submit form
       =========================================================== */
    const handleSubmit = async (e) => {
        e.preventDefault();
        setFormError(null);

        if (!form.titulo.trim()) { setFormError('El título es requerido.'); return; }
        if (!form.slug.trim())   { setFormError('El slug es requerido.'); return; }
        if (form.modo === 'visual') {
            if (!Array.isArray(form.bloques) || form.bloques.length === 0) {
                setFormError('Agrega al menos un bloque, o cambia al editor HTML.'); return;
            }
        } else if (!form.contenido.trim() || form.contenido === '<br>') {
            setFormError('El contenido no puede estar vacío.'); return;
        }

        setSubmitting(true);
        try {
            const fd = new FormData();
            fd.append('titulo', form.titulo.trim());
            fd.append('slug', form.slug.trim());
            fd.append('subtitulo', form.subtitulo.trim());
            fd.append('seccion', form.seccion);
            // En modo visual, el HTML (contenido) se REGENERA desde los bloques para que
            // refleje exactamente lo editado (y sirva de respaldo a buscador/listados).
            fd.append('contenido', form.modo === 'visual' ? bloquesAHtml(form.bloques || []) : (form.contenido || ''));
            fd.append('bloques', JSON.stringify(form.modo === 'visual' ? (form.bloques || []) : []));
            fd.append('publicado', form.publicado ? 'true' : 'false');
            fd.append('destacado', form.destacado ? 'true' : 'false');
            fd.append('orden', String(form.orden || 0));
            fd.append('adjuntos', JSON.stringify(existingAttachments));
            if (coverFile) fd.append('imagen_portada', coverFile);
            attachFiles.forEach(f => fd.append('adjuntos', f));

            if (editingId) {
                await pagesService.updatePage(editingId, fd);
                showToast('Página actualizada correctamente.', 'success');
            } else {
                await pagesService.createPage(fd);
                showToast('Página creada correctamente.', 'success');
            }

            setShowModal(false);
            loadPages();
        } catch (err) {
            const msg = err?.response?.data?.error || err?.response?.data?.message || err?.message || 'Error al guardar la página.';
            setFormError(msg);
        } finally {
            setSubmitting(false);
        }
    };

    /* ===========================================================
       Toggle status
       =========================================================== */
    const handleToggle = async (page) => {
        try {
            await pagesService.togglePageStatus(page.id);
            showToast(`Página ${page.publicado ? 'despublicada' : 'publicada'}.`, 'success');
            loadPages();
        } catch (err) {
            showToast('Error al cambiar el estado.', 'error');
        }
    };

    /* ===========================================================
       Delete
       =========================================================== */
    const handleDelete = async () => {
        if (!confirmDelete) return;
        try {
            await pagesService.deletePage(confirmDelete.id);
            showToast('Página eliminada.', 'success');
            setConfirmDelete(null);
            loadPages();
        } catch (err) {
            const msg = err?.response?.data?.error || 'Error al eliminar. Es posible que sea una página estructural protegida.';
            showToast(msg, 'error');
            setConfirmDelete(null);
        }
    };

    /* ===========================================================
       Render
       =========================================================== */
    return (
        <div className="pages-admin">
            {/* Toast */}
            {toast && (
                <div
                    style={{
                        position: 'fixed', top: 20, right: 20, zIndex: 9999,
                        background: toast.type === 'success' ? '#1a6936' : '#c0392b',
                        color: '#fff', padding: '12px 20px', borderRadius: 10,
                        boxShadow: '0 4px 20px rgba(0,0,0,.25)', display: 'flex',
                        alignItems: 'center', gap: 10, minWidth: 260
                    }}
                >
                    {toast.type === 'success' ? <CheckCircle size={18} /> : <AlertTriangle size={18} />}
                    {toast.msg}
                </div>
            )}

            {/* Header */}
            <div className="pages-admin-header">
                <h1><LayoutDashboard size={26} /> Gestión de Páginas y Artículos</h1>
                <div style={{ display: 'flex', gap: 10 }}>
                    <button className="btn-secondary" onClick={loadPages} title="Recargar">
                        <RefreshCw size={16} />
                    </button>
                    <button className="btn-primary" onClick={openCreate}>
                        <Plus size={18} /> Nueva Página
                    </button>
                </div>
            </div>

            {/* Stats */}
            <div className="pages-stats">
                <span className="stat-chip">Total: {pages.length}</span>
                <span className="stat-chip published">Publicadas: {publishedCount}</span>
                <span className="stat-chip draft">Borradores: {draftCount}</span>
            </div>

            {/* Toolbar */}
            <div className="pages-toolbar">
                <input
                    type="text"
                    placeholder="Buscar por título o slug…"
                    value={filterSearch}
                    onChange={e => setFilterSearch(e.target.value)}
                    style={{ minWidth: 220 }}
                />
                <select value={filterSeccion} onChange={e => setFilterSeccion(e.target.value)}>
                    {seccionesOpciones.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
                <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
                    <option value="">Todos los estados</option>
                    <option value="publicado">Publicadas</option>
                    <option value="borrador">Borradores</option>
                </select>
                {hasActiveFilters && (
                    <button type="button" className="btn-secondary" onClick={clearFilters} style={{ padding: '7px 12px', fontSize: '0.82rem' }}>
                        <X size={14} /> Limpiar filtros
                    </button>
                )}
            </div>

            {/* Table */}
            {loading ? (
                <div className="pages-loading"><Loader size={32} style={{ animation: 'spin 1s linear infinite' }} /> Cargando páginas…</div>
            ) : error ? (
                <div className="pages-empty" style={{ color: '#c0392b' }}>
                    <AlertTriangle size={40} />
                    <p>{error}</p>
                    <button className="btn-secondary" onClick={loadPages}>Reintentar</button>
                </div>
            ) : filteredPages.length === 0 ? (
                <div className="pages-empty">
                    <FileText size={48} />
                    <p>No hay páginas que coincidan con los filtros.</p>
                    <button className="btn-primary" onClick={openCreate}><Plus size={16} /> Crear primera página</button>
                </div>
            ) : (
                <div className="pages-table-wrapper">
                    <table className="pages-table">
                        <thead>
                            <tr>
                                <th style={{ width: 40 }}>#</th>
                                <th className="sortable-th" onClick={() => toggleColumnSort('titulo')} title="Ordenar por título">
                                    Título {renderSortArrow('titulo')}
                                </th>
                                <th>Slug</th>
                                <th>Sección</th>
                                <th>Estado</th>
                                <th>Dest.</th>
                                <th className="sortable-th" onClick={() => toggleColumnSort('visitas')} title="Ordenar por visitas">
                                    Visitas {renderSortArrow('visitas')}
                                </th>
                                <th className="sortable-th" onClick={() => toggleColumnSort('created')} title="Ordenar por fecha de creación">
                                    Creación {renderSortArrow('created')}
                                </th>
                                <th className="sortable-th" onClick={() => toggleColumnSort('updated')} title="Ordenar por fecha de actualización">
                                    Actualización {renderSortArrow('updated')}
                                </th>
                                <th>Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredPages.map((page, idx) => (
                                <tr key={page.id}>
                                    <td style={{ color: '#999', fontSize: '0.8rem' }}>{idx + 1}</td>
                                    <td className="title-cell" title={page.titulo}>{page.titulo}</td>
                                    <td className="slug-cell" title={page.slug}>{page.slug}</td>
                                    <td>
                                        <span className="badge badge-seccion">{page.seccion || '—'}</span>
                                    </td>
                                    <td>
                                        <span className={`badge ${page.publicado ? 'badge-published' : 'badge-draft'}`}>
                                            {page.publicado ? 'Publicada' : 'Borrador'}
                                        </span>
                                    </td>
                                    <td style={{ textAlign: 'center' }}>
                                        {page.destacado ? <Star size={15} style={{ color: '#e67e22' }} /> : <span style={{ color: '#ccc' }}>—</span>}
                                    </td>
                                    <td style={{ color: '#546e9a', fontSize: '0.82rem' }}>{page.visitas ?? 0}</td>
                                    <td className="date-cell">{formatDateTime(page.created_at)}</td>
                                    <td className="date-cell">{formatDateTime(page.updated_at)}</td>
                                    <td>
                                        <div style={{ display: 'flex', gap: 2 }}>
                                            {/* Ver en vivo */}
                                            <a
                                                href={`/pagina/${page.slug}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="btn-icon"
                                                title="Ver en vivo"
                                            >
                                                <ExternalLink size={15} />
                                            </a>
                                            {/* Editar */}
                                            <button className="btn-icon" title="Editar" onClick={() => openEdit(page)}>
                                                <Edit size={15} />
                                            </button>
                                            {/* Toggle publicar */}
                                            <button
                                                className={`btn-icon ${page.publicado ? '' : 'success'}`}
                                                title={page.publicado ? 'Despublicar' : 'Publicar'}
                                                onClick={() => handleToggle(page)}
                                            >
                                                {page.publicado ? <EyeOff size={15} /> : <Eye size={15} />}
                                            </button>
                                            {/* Eliminar */}
                                            <button
                                                className="btn-icon danger"
                                                title="Eliminar"
                                                onClick={() => setConfirmDelete({ id: page.id, titulo: page.titulo })}
                                            >
                                                <Trash2 size={15} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* =========================================================
                Create / Edit Modal
                ========================================================= */}
            {showModal && (
                <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) setShowModal(false); }}>
                    <div className="page-modal">
                        <div className="page-modal-header">
                            <h2>
                                <FileText size={20} />
                                {editingId ? 'Editar Página' : 'Nueva Página'}
                            </h2>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                {editingId && form.slug && (
                                    <button
                                        type="button"
                                        className="btn-secondary"
                                        onClick={() => navigate(`/pagina/${form.slug}`)}
                                        title="Ver la página como visitante"
                                    >
                                        <ExternalLink size={15} /> Volver a la página
                                    </button>
                                )}
                                <button className="modal-close-btn" onClick={() => setShowModal(false)}>
                                    <X size={22} />
                                </button>
                            </div>
                        </div>

                        <form onSubmit={handleSubmit}>
                            <div className="page-modal-body">
                                {formError && (
                                    <div style={{ background: '#fde8e8', border: '1px solid #f5a0a0', borderRadius: 8, padding: '10px 14px', marginBottom: 16, color: '#c0392b', display: 'flex', alignItems: 'center', gap: 8 }}>
                                        <AlertTriangle size={16} /> {formError}
                                    </div>
                                )}

                                {/* Row 1: título + sección */}
                                <div className="form-grid-2">
                                    <div className="form-group">
                                        <label>Título *</label>
                                        <input
                                            type="text"
                                            value={form.titulo}
                                            onChange={e => handleField('titulo', e.target.value)}
                                            placeholder="Título de la página"
                                            required
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>Sección</label>
                                        <select value={form.seccion} onChange={e => handleField('seccion', e.target.value)}>
                                            {seccionesOpciones.slice(1).map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                                        </select>
                                    </div>
                                </div>

                                {/* Row 2: slug + subtítulo + orden */}
                                <div className="form-grid-3">
                                    <div className="form-group">
                                        <label>Slug (URL) *</label>
                                        <input
                                            type="text"
                                            value={form.slug}
                                            onChange={e => handleField('slug', slugify(e.target.value))}
                                            placeholder="slug-de-la-pagina"
                                            required
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>Subtítulo</label>
                                        <input
                                            type="text"
                                            value={form.subtitulo}
                                            onChange={e => handleField('subtitulo', e.target.value)}
                                            placeholder="Subtítulo o descripción corta"
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>Orden</label>
                                        <input
                                            type="number"
                                            value={form.orden}
                                            onChange={e => handleField('orden', parseInt(e.target.value) || 0)}
                                            min={0}
                                        />
                                    </div>
                                </div>

                                {/* Checks */}
                                <div className="form-checks" style={{ marginBottom: 16 }}>
                                    <label className="form-check-label">
                                        <input
                                            type="checkbox"
                                            checked={form.publicado}
                                            onChange={e => handleField('publicado', e.target.checked)}
                                        />
                                        <Eye size={15} /> Publicada
                                    </label>
                                    <label className="form-check-label">
                                        <input
                                            type="checkbox"
                                            checked={form.destacado}
                                            onChange={e => handleField('destacado', e.target.checked)}
                                        />
                                        <Star size={15} /> Destacada
                                    </label>
                                </div>

                                {/* Content */}
                                <div className="form-group" style={{ marginBottom: 16 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8, flexWrap: 'wrap' }}>
                                        <label style={{ margin: 0 }}>Contenido *</label>
                                        <div className="editor-mode-toggle">
                                            <button type="button" className={form.modo === 'visual' ? 'active' : ''} onClick={() => handleField('modo', 'visual')}>Editor visual (bloques)</button>
                                            <button type="button" className={form.modo === 'html' ? 'active' : ''} onClick={() => {
                                                if (Array.isArray(form.bloques) && form.bloques.length > 0 && !window.confirm('Al pasar a HTML se mostrará solo el HTML y se dejarán de usar los bloques actuales. ¿Continuar?')) return;
                                                handleField('modo', 'html');
                                            }}>HTML</button>
                                        </div>
                                    </div>
                                    {form.modo === 'visual' ? (
                                        <BlockEditor
                                            bloques={form.bloques || []}
                                            onChange={bl => handleField('bloques', bl)}
                                            puedeHtml={isSuperuser()}
                                        />
                                    ) : (
                                        <>
                                            <button
                                                type="button"
                                                className="blked-btn"
                                                style={{ marginBottom: 8 }}
                                                onClick={() => {
                                                    const b = htmlABloques(form.contenido || '');
                                                    if (!b.length) {
                                                        setFormError('No se detectó contenido convertible automáticamente. Edita el HTML manualmente.');
                                                        return;
                                                    }
                                                    if (window.confirm(`Se detectaron ${b.length} bloque(s). ¿Pasar al editor visual con este contenido? (podrás ajustarlo)`)) {
                                                        handleField('bloques', b);
                                                        handleField('modo', 'visual');
                                                    }
                                                }}
                                            >🔄 Convertir a bloques (mejor esfuerzo)</button>
                                            <RichEditor
                                                value={form.contenido}
                                                onChange={val => handleField('contenido', val)}
                                            />
                                        </>
                                    )}
                                </div>

                                {/* Cover image */}
                                <div className="form-group" style={{ marginBottom: 16 }}>
                                    <label><Image size={14} style={{ verticalAlign: 'middle' }} /> Imagen de portada</label>
                                    <label className="file-upload-area">
                                        <input type="file" accept="image/*" onChange={handleCover} />
                                        {coverFile ? coverFile.name : 'Clic para seleccionar imagen (JPG, PNG, WebP)'}
                                    </label>
                                    {coverPreview && (
                                        <div className="cover-preview">
                                            <img src={coverPreview} alt="Portada" />
                                            <button type="button" className="btn-icon danger" onClick={() => { setCoverFile(null); setCoverPreview(null); }}>
                                                <X size={14} /> Quitar
                                            </button>
                                        </div>
                                    )}
                                </div>

                                {/* Attachments */}
                                <div className="form-group">
                                    <label><Paperclip size={14} style={{ verticalAlign: 'middle' }} /> Adjuntos (PDF)</label>
                                    <label className="file-upload-area">
                                        <input type="file" accept=".pdf" multiple onChange={handleAttachments} />
                                        Clic para adjuntar documentos PDF (pueden ser varios)
                                    </label>
                                    {(existingAttachments.length > 0 || attachFiles.length > 0) && (
                                        <div className="attachment-list">
                                            {existingAttachments.map((doc, i) => (
                                                <div key={`ex-${i}`} className="attachment-item">
                                                    <Paperclip size={13} /> {doc.nombre || doc.url} <small style={{ color: '#64748b' }}>(guardado)</small>
                                                    <button type="button" className="remove-attach" onClick={() => removeExistingAttach(i)}><X size={13} /></button>
                                                </div>
                                            ))}
                                            {attachFiles.map((f, i) => (
                                                <div key={`new-${i}`} className="attachment-item">
                                                    <Paperclip size={13} /> {f.name}
                                                    <button type="button" className="remove-attach" onClick={() => removeAttach(i)}><X size={13} /></button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="page-modal-footer">
                                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>
                                    Cancelar
                                </button>
                                <button type="submit" className="btn-primary" disabled={submitting}>
                                    {submitting ? <><Loader size={16} /> Guardando…</> : <><CheckCircle size={16} /> {editingId ? 'Actualizar' : 'Crear Página'}</>}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* =========================================================
                Confirm Delete Modal
                ========================================================= */}
            {confirmDelete && (
                <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) setConfirmDelete(null); }}>
                    <div className="confirm-dialog">
                        <AlertTriangle size={40} style={{ color: '#c0392b', marginBottom: 12 }} />
                        <h3>¿Eliminar página?</h3>
                        <p>
                            Se eliminará permanentemente <strong>"{confirmDelete.titulo}"</strong>.<br />
                            Las páginas estructurales del hospital no se pueden eliminar.
                        </p>
                        <div className="confirm-dialog-buttons">
                            <button className="btn-secondary" onClick={() => setConfirmDelete(null)}>Cancelar</button>
                            <button className="btn-danger" onClick={handleDelete}>Sí, eliminar</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
