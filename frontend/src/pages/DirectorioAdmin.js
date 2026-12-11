import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import directoryService from '../services/api/directory.service';
import {
    Phone, Plus, Edit, Trash2, Save, X,
    AlertTriangle, CheckCircle, Loader, RefreshCw, Download
} from 'lucide-react';
import './DirectorioAdmin.css';

/* ============================================================
   Áreas predefinidas (sugerencias para el select)
   ============================================================ */
const AREAS_PREDEFINIDAS = [
    'Administrativo', 'Asistencial', 'Atención al Usuario',
    'Biomédica', 'Calidad', 'Central', 'Diagnósticos',
    'Educación', 'Farmacia', 'Financiero', 'Gerencia',
    'Jurídica', 'Laboratorio', 'Mantenimiento', 'Quirófano',
    'Servicios Generales', 'Sistemas', 'Talento Humano', 'Urgencias',
];

const defaultForm = { departamento: '', extension: '', area: '' };

export default function DirectorioAdmin() {
    const { isSuperuser, hasPermission } = useAuth();

    const [entries, setEntries] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Filtros
    const [search, setSearch] = useState('');
    const [filterArea, setFilterArea] = useState('');
    const [areas, setAreas] = useState([]);

    // Modal crear/editar
    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(defaultForm);
    const [submitting, setSubmitting] = useState(false);
    const [formError, setFormError] = useState('');

    // Confirmar eliminar
    const [confirmDel, setConfirmDel] = useState(null);

    // Toast
    const [toast, setToast] = useState(null);
    const showToast = (msg, type = 'success') => {
        setToast({ msg, type });
        setTimeout(() => setToast(null), 3500);
    };

    /* ---- Load ---- */
    const load = useCallback(async () => {
        setLoading(true); setError(null);
        try {
            const [data, areasData] = await Promise.all([
                directoryService.getAllDirectory(),
                directoryService.getAreas(),
            ]);
            setEntries(data);
            setAreas(areasData.length ? areasData : AREAS_PREDEFINIDAS);
        } catch {
            setError('No se pudo cargar el directorio.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    // Guard — después de todos los hooks
    const canEdit = isSuperuser() || (hasPermission && hasPermission('directorio'));
    if (!canEdit) {
        return (
            <div style={{ padding: 40, textAlign: 'center', color: '#c0392b' }}>
                <AlertTriangle size={48} />
                <h2>Acceso denegado</h2>
            </div>
        );
    }

    /* ---- Filtered ---- */
    const filtered = entries.filter(e => {
        const q = search.toLowerCase();
        const matchQ = !q ||
            e.departamento.toLowerCase().includes(q) ||
            e.extension.includes(q);
        const matchArea = !filterArea || e.area === filterArea;
        return matchQ && matchArea;
    });

    /* ---- Open create ---- */
    const openCreate = () => {
        setEditingId(null);
        setForm(defaultForm);
        setFormError('');
        setShowModal(true);
    };

    /* ---- Open edit ---- */
    const openEdit = (entry) => {
        setEditingId(entry.id);
        setForm({ departamento: entry.departamento, extension: entry.extension, area: entry.area || '' });
        setFormError('');
        setShowModal(true);
    };

    /* ---- Submit ---- */
    const handleSubmit = async (e) => {
        e.preventDefault();
        setFormError('');
        if (!form.departamento.trim()) { setFormError('El nombre del departamento es requerido.'); return; }
        if (!form.extension.trim())   { setFormError('La extensión es requerida.'); return; }
        setSubmitting(true);
        try {
            const payload = {
                departamento: form.departamento.trim().toUpperCase(),
                extension: form.extension.trim(),
                area: form.area.trim() || null,
            };
            if (editingId) {
                await directoryService.updateEntry(editingId, payload);
                showToast('Extensión actualizada.');
            } else {
                await directoryService.createEntry(payload);
                showToast('Extensión creada.');
            }
            setShowModal(false);
            load();
        } catch (err) {
            setFormError(err?.response?.data?.error || 'Error al guardar.');
        } finally {
            setSubmitting(false);
        }
    };

    /* ---- Delete ---- */
    const handleDelete = async () => {
        if (!confirmDel) return;
        try {
            await directoryService.deleteEntry(confirmDel.id);
            showToast('Extensión eliminada.');
            setConfirmDel(null);
            load();
        } catch {
            showToast('Error al eliminar.', 'error');
            setConfirmDel(null);
        }
    };

    /* ---- Export CSV ---- */
    const exportCSV = () => {
        const rows = [['ID', 'Departamento', 'Extensión', 'Área'],
            ...entries.map(e => [e.id, e.departamento, e.extension, e.area || ''])];
        const csv = rows.map(r => r.map(c => `"${c}"`).join(',')).join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url;
        a.download = 'directorio_telefónico.csv'; a.click();
        URL.revokeObjectURL(url);
    };

    /* ============================================================
       Render
       ============================================================ */
    return (
        <div className="dir-admin">
            {/* Toast */}
            {toast && (
                <div className={`dir-toast ${toast.type}`}>
                    {toast.type === 'success' ? <CheckCircle size={18} /> : <AlertTriangle size={18} />}
                    {toast.msg}
                </div>
            )}

            {/* Header */}
            <div className="dir-admin-header">
                <h1><Phone size={24} /> Gestión del Directorio Telefónico</h1>
                <div style={{ display: 'flex', gap: 8 }}>
                    <button className="btn-secondary" title="Exportar CSV" onClick={exportCSV}>
                        <Download size={16} /> CSV
                    </button>
                    <button className="btn-secondary" onClick={load} title="Recargar">
                        <RefreshCw size={16} />
                    </button>
                    <button className="btn-primary" onClick={openCreate}>
                        <Plus size={18} /> Nueva Extensión
                    </button>
                </div>
            </div>

            {/* Stats */}
            <div className="dir-stats">
                <span className="dir-stat">Total: {entries.length}</span>
                <span className="dir-stat">Mostrando: {filtered.length}</span>
                <span className="dir-stat">Áreas: {areas.length}</span>
            </div>

            {/* Toolbar */}
            <div className="dir-toolbar">
                <input
                    type="text"
                    placeholder="Buscar departamento o extensión…"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    style={{ minWidth: 240 }}
                />
                <select value={filterArea} onChange={e => setFilterArea(e.target.value)}>
                    <option value="">Todas las áreas</option>
                    {areas.map(a => <option key={a} value={a}>{a}</option>)}
                </select>
            </div>

            {/* Table */}
            {loading ? (
                <div className="dir-loading"><Loader size={28} /> Cargando directorio…</div>
            ) : error ? (
                <div className="dir-loading" style={{ color: '#c0392b' }}>
                    <AlertTriangle size={36} /><p>{error}</p>
                    <button className="btn-secondary" onClick={load}>Reintentar</button>
                </div>
            ) : (
                <div className="dir-table-wrapper">
                    <table className="dir-table">
                        <thead>
                            <tr>
                                <th style={{ width: 50 }}>#</th>
                                <th>Departamento / Área</th>
                                <th>Extensión</th>
                                <th>Área</th>
                                <th style={{ width: 90 }}>Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.length === 0 ? (
                                <tr>
                                    <td colSpan={5} style={{ textAlign: 'center', padding: 32, color: '#888' }}>
                                        No hay resultados.
                                    </td>
                                </tr>
                            ) : filtered.map((entry, idx) => (
                                <tr key={entry.id}>
                                    <td style={{ color: '#aaa', fontSize: '0.78rem' }}>{idx + 1}</td>
                                    <td style={{ fontWeight: 600, color: '#1a2744' }}>{entry.departamento}</td>
                                    <td><span className="ext-chip">{entry.extension}</span></td>
                                    <td>{entry.area && <span className="area-badge">{entry.area}</span>}</td>
                                    <td>
                                        <div style={{ display: 'flex', gap: 2 }}>
                                            <button className="btn-icon" title="Editar" onClick={() => openEdit(entry)}>
                                                <Edit size={15} />
                                            </button>
                                            <button className="btn-icon danger" title="Eliminar"
                                                onClick={() => setConfirmDel({ id: entry.id, departamento: entry.departamento })}>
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
                Modal crear / editar
                ========================================================= */}
            {showModal && (
                <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) setShowModal(false); }}>
                    <div className="dir-modal">
                        <div className="dir-modal-header">
                            <h2><Phone size={18} /> {editingId ? 'Editar extensión' : 'Nueva extensión'}</h2>
                            <button className="modal-close-btn" onClick={() => setShowModal(false)}><X size={20} /></button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="dir-modal-body">
                                {formError && (
                                    <div style={{ background: '#fde8e8', border: '1px solid #f5a0a0', borderRadius: 8, padding: '10px 14px', marginBottom: 14, color: '#c0392b', display: 'flex', gap: 8, alignItems: 'center' }}>
                                        <AlertTriangle size={15} /> {formError}
                                    </div>
                                )}
                                <div className="form-group">
                                    <label>Departamento / Dependencia *</label>
                                    <input
                                        type="text"
                                        value={form.departamento}
                                        onChange={e => setForm(f => ({ ...f, departamento: e.target.value }))}
                                        placeholder="Ej: GERENCIA SECRETARIA"
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Extensión *</label>
                                    <input
                                        type="text"
                                        value={form.extension}
                                        onChange={e => setForm(f => ({ ...f, extension: e.target.value }))}
                                        placeholder="Ej: 502 o 502-503"
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Área</label>
                                    <select value={form.area} onChange={e => setForm(f => ({ ...f, area: e.target.value }))}>
                                        <option value="">Sin área</option>
                                        {AREAS_PREDEFINIDAS.map(a => <option key={a} value={a}>{a}</option>)}
                                    </select>
                                </div>
                            </div>
                            <div className="dir-modal-footer">
                                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Cancelar</button>
                                <button type="submit" className="btn-primary" disabled={submitting}>
                                    {submitting ? <><Loader size={15} /> Guardando…</> : <><Save size={15} /> {editingId ? 'Actualizar' : 'Guardar'}</>}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Confirm delete */}
            {confirmDel && (
                <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) setConfirmDel(null); }}>
                    <div className="confirm-dialog">
                        <AlertTriangle size={36} style={{ color: '#c0392b', marginBottom: 10 }} />
                        <h3>¿Eliminar extensión?</h3>
                        <p>Se eliminará <strong>{confirmDel.departamento}</strong> del directorio.</p>
                        <div className="confirm-buttons">
                            <button className="btn-secondary" onClick={() => setConfirmDel(null)}>Cancelar</button>
                            <button className="btn-danger" onClick={handleDelete}>Sí, eliminar</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
