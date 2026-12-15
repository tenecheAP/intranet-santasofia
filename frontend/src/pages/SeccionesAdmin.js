import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import seccionesService from '../services/api/secciones.service';
import {
    Plus, Trash2, Save, ArrowUp, ArrowDown, Eye, EyeOff, Loader, AlertTriangle, CheckCircle
} from 'lucide-react';
import './SeccionesAdmin.css';

const esExterno = (url) => /^https?:\/\//i.test(url || '');

const SeccionesAdmin = () => {
    const { isSuperuser } = useAuth();

    const [secciones, setSecciones] = useState([]);
    const [loading, setLoading] = useState(true);
    const [toast, setToast] = useState(null);
    const [nuevaSeccion, setNuevaSeccion] = useState('');
    const [nuevoItem, setNuevoItem] = useState({}); // { [seccionId]: {titulo, url} }
    const [draft, setDraft] = useState({});          // { sectionId: nombre, itemId: {titulo,url} }

    const showToast = (msg, type = 'success') => {
        setToast({ msg, type });
        setTimeout(() => setToast(null), 3200);
    };

    const cargar = useCallback(async () => {
        setLoading(true);
        try {
            const data = await seccionesService.getAllAdmin();
            setSecciones(data);
            const d = {};
            data.forEach((sec) => {
                d[`sec_${sec.id}`] = sec.nombre;
                (sec.items || []).forEach((it) => { d[`item_${it.id}`] = { titulo: it.titulo, url: it.url }; });
            });
            setDraft(d);
        } catch (e) {
            showToast('No se pudieron cargar las secciones.', 'error');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { cargar(); }, [cargar]);

    /* --------- Secciones --------- */
    const crearSeccion = async (e) => {
        e.preventDefault();
        if (!nuevaSeccion.trim()) return;
        try {
            await seccionesService.createSeccion({ nombre: nuevaSeccion.trim() });
            setNuevaSeccion('');
            showToast('Sección creada.');
            cargar();
        } catch (err) {
            showToast(err.message || 'Error al crear la sección.', 'error');
        }
    };

    const guardarSeccion = async (sec) => {
        const nombre = draft[`sec_${sec.id}`];
        if (!nombre || !nombre.trim()) return showToast('El nombre no puede estar vacío.', 'error');
        try {
            await seccionesService.updateSeccion(sec.id, { nombre: nombre.trim() });
            showToast('Sección actualizada.');
            cargar();
        } catch (err) {
            showToast(err.message || 'Error al guardar.', 'error');
        }
    };

    const toggleSeccion = async (sec) => {
        try {
            await seccionesService.updateSeccion(sec.id, { activo: !sec.activo });
            cargar();
        } catch (err) {
            showToast(err.message || 'Error al cambiar el estado.', 'error');
        }
    };

    const eliminarSeccion = async (sec) => {
        if (!window.confirm(`¿Eliminar la sección "${sec.nombre}" y todos sus enlaces? Las páginas de esa sección se moverán a "Más Secciones".`)) return;
        try {
            await seccionesService.deleteSeccion(sec.id);
            showToast('Sección eliminada.');
            cargar();
        } catch (err) {
            showToast(err.message || 'Error al eliminar.', 'error');
        }
    };

    const moverSeccion = async (index, dir) => {
        const arr = [...secciones];
        const j = index + dir;
        if (j < 0 || j >= arr.length) return;
        [arr[index], arr[j]] = [arr[j], arr[index]];
        try {
            await seccionesService.reorderSecciones(arr.map((s, i) => ({ id: s.id, orden: i })));
            cargar();
        } catch (err) {
            showToast(err.message || 'Error al reordenar.', 'error');
        }
    };

    /* --------- Items --------- */
    const crearItem = async (secId) => {
        const form = nuevoItem[secId] || {};
        if (!form.titulo || !form.url) return showToast('Título y enlace son obligatorios.', 'error');
        try {
            await seccionesService.createItem(secId, { titulo: form.titulo, url: form.url });
            setNuevoItem((p) => ({ ...p, [secId]: { titulo: '', url: '' } }));
            showToast('Enlace agregado.');
            cargar();
        } catch (err) {
            showToast(err.message || 'Error al agregar el enlace.', 'error');
        }
    };

    const guardarItem = async (item) => {
        const d = draft[`item_${item.id}`];
        if (!d || !d.titulo || !d.url) return showToast('Título y enlace son obligatorios.', 'error');
        try {
            await seccionesService.updateItem(item.id, { titulo: d.titulo, url: d.url });
            showToast('Enlace actualizado.');
            cargar();
        } catch (err) {
            showToast(err.message || 'Error al guardar.', 'error');
        }
    };

    const toggleItem = async (item) => {
        try {
            await seccionesService.updateItem(item.id, { activo: !item.activo });
            cargar();
        } catch (err) {
            showToast(err.message || 'Error al cambiar el estado.', 'error');
        }
    };

    const eliminarItem = async (item) => {
        if (!window.confirm(`¿Eliminar el enlace "${item.titulo}"?`)) return;
        try {
            await seccionesService.deleteItem(item.id);
            showToast('Enlace eliminado.');
            cargar();
        } catch (err) {
            showToast(err.message || 'Error al eliminar.', 'error');
        }
    };

    const moverItem = async (sec, index, dir) => {
        const items = [...(sec.items || [])];
        const j = index + dir;
        if (j < 0 || j >= items.length) return;
        [items[index], items[j]] = [items[j], items[index]];
        try {
            await seccionesService.reorderItems(items.map((it, i) => ({ id: it.id, orden: i })));
            cargar();
        } catch (err) {
            showToast(err.message || 'Error al reordenar.', 'error');
        }
    };

    if (!isSuperuser || !isSuperuser()) {
        return (
            <div className="secciones-admin">
                <div className="sec-bloqueo">
                    <AlertTriangle size={40} />
                    <p>Solo el superusuario puede administrar las secciones del menú.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="secciones-admin">
            {toast && (
                <div className={`sec-toast ${toast.type}`}>
                    {toast.type === 'success' ? <CheckCircle size={18} /> : <AlertTriangle size={18} />}
                    {toast.msg}
                </div>
            )}

            <header className="sec-header">
                <div>
                    <h1>Secciones del Menú</h1>
                    <p>Renombra, reordena, activa/desactiva y crea las secciones que aparecen en el menú superior. El menú se arma solo con estos datos.</p>
                </div>
            </header>

            <form className="sec-nueva" onSubmit={crearSeccion}>
                <input
                    type="text"
                    placeholder="Nombre de la nueva sección (ej. Comunicaciones)"
                    value={nuevaSeccion}
                    onChange={(e) => setNuevaSeccion(e.target.value)}
                />
                <button type="submit"><Plus size={16} /> Crear sección</button>
            </form>

            {loading ? (
                <div className="sec-loading"><Loader className="sec-spin" size={26} /> Cargando…</div>
            ) : (
                secciones.map((sec, si) => (
                    <section key={sec.id} className={`sec-card ${sec.activo ? '' : 'inactiva'}`}>
                        <div className="sec-card-head">
                            <div className="sec-orden">
                                <button type="button" onClick={() => moverSeccion(si, -1)} disabled={si === 0} title="Subir"><ArrowUp size={15} /></button>
                                <button type="button" onClick={() => moverSeccion(si, 1)} disabled={si === secciones.length - 1} title="Bajar"><ArrowDown size={15} /></button>
                            </div>
                            <input
                                className="sec-nombre"
                                value={draft[`sec_${sec.id}`] ?? sec.nombre}
                                onChange={(e) => setDraft((p) => ({ ...p, [`sec_${sec.id}`]: e.target.value }))}
                            />
                            <span className="sec-slug">/{sec.slug}</span>
                            <div className="sec-card-actions">
                                <button type="button" className="btn-guardar" onClick={() => guardarSeccion(sec)} title="Guardar nombre"><Save size={15} /></button>
                                <button type="button" className={sec.activo ? 'btn-toggle on' : 'btn-toggle'} onClick={() => toggleSeccion(sec)} title={sec.activo ? 'Desactivar' : 'Activar'}>
                                    {sec.activo ? <Eye size={15} /> : <EyeOff size={15} />}
                                </button>
                                <button type="button" className="btn-eliminar" onClick={() => eliminarSeccion(sec)} title="Eliminar sección"><Trash2 size={15} /></button>
                            </div>
                        </div>

                        <ul className="sec-items">
                            {(sec.items || []).length === 0 && <li className="sec-vacio">Sin enlaces. Agrega uno abajo.</li>}
                            {(sec.items || []).map((item, ii) => (
                                <li key={item.id} className={item.activo ? '' : 'item-inactivo'}>
                                    <div className="sec-item-orden">
                                        <button type="button" onClick={() => moverItem(sec, ii, -1)} disabled={ii === 0} title="Subir"><ArrowUp size={13} /></button>
                                        <button type="button" onClick={() => moverItem(sec, ii, 1)} disabled={ii === (sec.items.length - 1)} title="Bajar"><ArrowDown size={13} /></button>
                                    </div>
                                    <input
                                        className="item-titulo"
                                        value={(draft[`item_${item.id}`] || {}).titulo ?? item.titulo}
                                        onChange={(e) => setDraft((p) => ({ ...p, [`item_${item.id}`]: { ...(p[`item_${item.id}`] || item), titulo: e.target.value } }))}
                                    />
                                    <input
                                        className="item-url"
                                        value={(draft[`item_${item.id}`] || {}).url ?? item.url}
                                        onChange={(e) => setDraft((p) => ({ ...p, [`item_${item.id}`]: { ...(p[`item_${item.id}`] || item), url: e.target.value } }))}
                                    />
                                    {esExterno(item.url) && <span className="item-ext" title="Enlace externo">↗</span>}
                                    <div className="sec-item-actions">
                                        <button type="button" className="btn-guardar" onClick={() => guardarItem(item)} title="Guardar"><Save size={14} /></button>
                                        <button type="button" className={item.activo ? 'btn-toggle on' : 'btn-toggle'} onClick={() => toggleItem(item)} title={item.activo ? 'Ocultar' : 'Mostrar'}>
                                            {item.activo ? <Eye size={14} /> : <EyeOff size={14} />}
                                        </button>
                                        <button type="button" className="btn-eliminar" onClick={() => eliminarItem(item)} title="Eliminar"><Trash2 size={14} /></button>
                                    </div>
                                </li>
                            ))}
                        </ul>

                        <div className="sec-nuevo-item">
                            <input
                                type="text"
                                placeholder="Título del enlace"
                                value={(nuevoItem[sec.id] || {}).titulo || ''}
                                onChange={(e) => setNuevoItem((p) => ({ ...p, [sec.id]: { ...(p[sec.id] || {}), titulo: e.target.value } }))}
                            />
                            <input
                                type="text"
                                placeholder="Enlace (/ruta-interna o https://…)"
                                value={(nuevoItem[sec.id] || {}).url || ''}
                                onChange={(e) => setNuevoItem((p) => ({ ...p, [sec.id]: { ...(p[sec.id] || {}), url: e.target.value } }))}
                            />
                            <button type="button" onClick={() => crearItem(sec.id)}><Plus size={15} /> Agregar</button>
                        </div>
                    </section>
                ))
            )}
        </div>
    );
};

export default SeccionesAdmin;
