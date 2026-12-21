import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import configService from '../services/api/config.service';
import { Plus, Trash2, ArrowUp, ArrowDown, Save, ListTree } from 'lucide-react';
import './MenuAdmin.css';

// Editor del menú del panel de administración (clave de config 'menu_admin').
// Permite organizar por secciones, agregar/quitar/reordenar enlaces y definir
// permisos (sección o solo superusuario).
const MenuAdmin = () => {
    const { isSuperuser } = useAuth();
    const [menu, setMenu] = useState({ secciones: [] });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [msg, setMsg] = useState(null);

    const aviso = (tipo, texto) => { setMsg({ tipo, texto }); setTimeout(() => setMsg(null), 4000); };

    useEffect(() => {
        configService.getConfig('menu_admin')
            .then(d => { if (d && Array.isArray(d.secciones)) setMenu(d); })
            .catch(() => aviso('error', 'No se pudo cargar el menú'))
            .finally(() => setLoading(false));
    }, []);

    const upd = (fn) => setMenu(prev => { const copia = JSON.parse(JSON.stringify(prev)); fn(copia); return copia; });
    const setSecCampo = (si, campo, val) => upd(m => { m.secciones[si][campo] = val; });
    const setItemCampo = (si, ii, campo, val) => upd(m => { m.secciones[si].items[ii][campo] = val; });
    const addSec = () => upd(m => { m.secciones.push({ titulo: 'Nueva sección', items: [] }); });
    const delSec = (si) => { if (window.confirm('¿Quitar la sección y sus enlaces?')) upd(m => { m.secciones.splice(si, 1); }); };
    const addItem = (si) => upd(m => { (m.secciones[si].items = m.secciones[si].items || []).push({ label: 'Nuevo enlace', url: '/admin/', icon: '', perm: '' }); });
    const delItem = (si, ii) => upd(m => { m.secciones[si].items.splice(ii, 1); });
    const moveSec = (si, dir) => upd(m => { const j = si + dir; if (j < 0 || j >= m.secciones.length) return; const [x] = m.secciones.splice(si, 1); m.secciones.splice(j, 0, x); });
    const moveItem = (si, ii, dir) => upd(m => { const a = m.secciones[si].items; const j = ii + dir; if (j < 0 || j >= a.length) return; const [x] = a.splice(ii, 1); a.splice(j, 0, x); });

    const guardar = async () => {
        setSaving(true);
        try { await configService.updateConfig('menu_admin', menu); aviso('ok', 'Menú guardado correctamente'); }
        catch (e) { aviso('error', e.message || 'No se pudo guardar'); }
        finally { setSaving(false); }
    };

    if (!isSuperuser || !isSuperuser()) {
        return <div className="menu-admin-page"><p>Acceso restringido al Superusuario.</p></div>;
    }

    return (
        <div className="menu-admin-page">
            <header className="ma-header">
                <div className="ma-title">
                    <ListTree size={26} />
                    <h1>Menú del panel de administración</h1>
                </div>
                <button className="ma-btn primary" onClick={guardar} disabled={saving}>
                    <Save size={16} /> {saving ? 'Guardando…' : 'Guardar cambios'}
                </button>
            </header>

            {msg && <div className={`ma-toast ${msg.tipo}`}>{msg.texto}</div>}
            <p className="ma-help">
                Organiza el menú por secciones. Cada enlace puede requerir una <b>sección</b> (permiso)
                o ser <b>solo para superusuario</b>. Los cambios se aplican tras guardar.
            </p>

            {loading ? <p>Cargando…</p> : (
                <div className="ma-sections">
                    {menu.secciones.map((sec, si) => (
                        <section className="ma-section" key={si}>
                            <div className="ma-section-head">
                                <input className="ma-sec-title" value={sec.titulo}
                                    onChange={e => setSecCampo(si, 'titulo', e.target.value)} placeholder="Título de la sección" />
                                <label className="ma-check" title="Toda la sección solo para superusuario">
                                    <input type="checkbox" checked={!!sec.superuserOnly}
                                        onChange={e => setSecCampo(si, 'superuserOnly', e.target.checked)} /> solo superusuario
                                </label>
                                <div className="ma-head-actions">
                                    <button className="ma-icon" onClick={() => moveSec(si, -1)} title="Subir"><ArrowUp size={15} /></button>
                                    <button className="ma-icon" onClick={() => moveSec(si, 1)} title="Bajar"><ArrowDown size={15} /></button>
                                    <button className="ma-icon danger" onClick={() => delSec(si)} title="Quitar sección"><Trash2 size={15} /></button>
                                </div>
                            </div>

                            <table className="ma-table">
                                <thead>
                                    <tr><th>Etiqueta</th><th>Ruta (URL)</th><th>Sección (permiso)</th><th>Icono (fontawesome)</th><th>Solo superuser</th><th></th></tr>
                                </thead>
                                <tbody>
                                    {(sec.items || []).map((it, ii) => (
                                        <tr key={ii}>
                                            <td><input value={it.label} onChange={e => setItemCampo(si, ii, 'label', e.target.value)} /></td>
                                            <td><input value={it.url} onChange={e => setItemCampo(si, ii, 'url', e.target.value)} placeholder="/admin/..." /></td>
                                            <td><input value={it.perm || ''} onChange={e => setItemCampo(si, ii, 'perm', e.target.value)} placeholder="p. ej. noticias" /></td>
                                            <td><input value={it.icon || ''} onChange={e => setItemCampo(si, ii, 'icon', e.target.value)} placeholder="fas fa-…" /></td>
                                            <td className="ma-center"><input type="checkbox" checked={!!it.superuserOnly} onChange={e => setItemCampo(si, ii, 'superuserOnly', e.target.checked)} /></td>
                                            <td className="ma-row-actions">
                                                <button className="ma-icon" onClick={() => moveItem(si, ii, -1)} title="Subir"><ArrowUp size={14} /></button>
                                                <button className="ma-icon" onClick={() => moveItem(si, ii, 1)} title="Bajar"><ArrowDown size={14} /></button>
                                                <button className="ma-icon danger" onClick={() => delItem(si, ii)} title="Quitar enlace"><Trash2 size={14} /></button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            <button className="ma-btn" onClick={() => addItem(si)}><Plus size={15} /> Agregar enlace</button>
                        </section>
                    ))}
                    <button className="ma-btn" onClick={addSec}><Plus size={16} /> Agregar sección</button>
                </div>
            )}
        </div>
    );
};

export default MenuAdmin;
