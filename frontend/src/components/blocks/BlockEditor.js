import React, { useState } from 'react';
import BlockForm from './BlockForm';
import BlockRenderer from './BlockRenderer';
import { TIPOS_BLOQUE, PLANTILLAS, bloqueVacio } from './templates';
import './BlockEditor.css';

const nombreTipo = (tipo) => (TIPOS_BLOQUE.find(t => t.tipo === tipo) || {}).nombre || tipo;

// Genera un id simple para bloques nuevos
const newId = () => 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// Editor de bloques. Props: bloques (array), onChange(bloques)
//   plantillasExtra: plantillas guardadas en el servidor ([{ id, nombre, descripcion, bloques }])
//   onGuardarPlantilla: (nombre, descripcion) => Promise  — habilita "Guardar como plantilla"
//   onActualizarPlantilla: (id, nombre, descripcion) => Promise — habilita editar plantillas guardadas
//   onEliminarPlantilla: (id) => Promise — habilita borrar plantillas del servidor
//   subirImagen: (file) => Promise<{url}> — subida de imágenes usada por el bloque Imagen
export default function BlockEditor({
    bloques = [], onChange, puedeHtml = false,
    plantillasExtra = [], onGuardarPlantilla = null, onActualizarPlantilla = null,
    onEliminarPlantilla = null, subirImagen = null
}) {
    const [sel, setSel] = useState(bloques.length ? 0 : -1);
    const [menuAdd, setMenuAdd] = useState(false);
    const [menuTpl, setMenuTpl] = useState(false);
    const [nombreTpl, setNombreTpl] = useState('');
    const [descTpl, setDescTpl] = useState('');
    const [editandoTplId, setEditandoTplId] = useState(null);
    const [verVisitante, setVerVisitante] = useState(false);

    const set = (arr) => onChange(arr);

    const agregar = (tipo) => {
        const nuevo = { ...bloqueVacio(tipo), id: newId() };
        set([...bloques, nuevo]);
        setSel(bloques.length);
        setMenuAdd(false);
    };
    const duplicar = (i) => {
        const copia = JSON.parse(JSON.stringify(bloques[i]));
        copia.id = newId();
        const arr = [...bloques];
        arr.splice(i + 1, 0, copia);
        set(arr); setSel(i + 1);
    };
    const eliminar = (i) => {
        const arr = bloques.filter((_, j) => j !== i);
        set(arr); setSel(Math.max(0, Math.min(i, arr.length - 1)));
    };
    const mover = (i, dir) => {
        const j = i + dir;
        if (j < 0 || j >= bloques.length) return;
        const arr = [...bloques];
        [arr[i], arr[j]] = [arr[j], arr[i]];
        set(arr); setSel(j);
    };
    const actualizarDatos = (i, datos) => {
        const arr = bloques.map((b, k) => k === i ? { ...b, datos } : b);
        set(arr);
    };
    const aplicarPlantilla = (tpl, modo) => {
        const nuevos = tpl.bloques.map(b => ({ ...JSON.parse(JSON.stringify(b)), id: newId() }));
        set(modo === 'reemplazar' ? nuevos : [...bloques, ...nuevos]);
        setSel(0);
        setMenuTpl(false);
    };
    const guardarComoPlantilla = async () => {
        if (!bloques.length) { alert('Agrega bloques antes de guardar una plantilla.'); return; }
        if (!nombreTpl.trim()) { alert('Escribe un nombre para la plantilla.'); return; }
        try {
            if (editandoTplId && onActualizarPlantilla) {
                await onActualizarPlantilla(editandoTplId, nombreTpl.trim(), descTpl.trim());
                setNombreTpl(''); setDescTpl(''); setEditandoTplId(null);
                alert('Plantilla actualizada.');
            } else if (onGuardarPlantilla) {
                await onGuardarPlantilla(nombreTpl.trim(), descTpl.trim());
                setNombreTpl(''); setDescTpl('');
                alert('Plantilla guardada. Ya puedes usarla en otras noticias.');
            }
        } catch (e) {
            alert('No se pudo guardar la plantilla: ' + (e.message || ''));
        }
    };
    const editarPlantilla = (t) => {
        // Carga la plantilla en el editor para modificarla y permite actualizarla.
        aplicarPlantilla(t, 'reemplazar');
        setEditandoTplId(t.id);
        setNombreTpl(t.nombre || '');
        setDescTpl(t.descripcion || '');
        setMenuTpl(true);
    };
    const cancelarEdicionPlantilla = () => {
        setEditandoTplId(null); setNombreTpl(''); setDescTpl('');
    };
    const borrarPlantilla = async (id) => {
        if (!onEliminarPlantilla) return;
        if (!window.confirm('¿Eliminar esta plantilla?')) return;
        try {
            await onEliminarPlantilla(id);
            if (editandoTplId === id) cancelarEdicionPlantilla();
        } catch (e) { alert('No se pudo eliminar: ' + (e.message || '')); }
    };

    const tiposDisponibles = TIPOS_BLOQUE.filter(t => t.tipo !== 'html' || puedeHtml);

    return (
        <div className="blked">
            <div className="blked-toolbar">
                <button type="button" className="blked-btn primary" onClick={() => { setMenuAdd(v => !v); setMenuTpl(false); }}>+ Agregar bloque</button>
                <button type="button" className="blked-btn" onClick={() => { setMenuTpl(v => !v); setMenuAdd(false); }}>📋 Plantillas</button>
                <button type="button" className={`blked-btn ${verVisitante ? 'active' : ''}`} onClick={() => setVerVisitante(v => !v)} title="Ver la página como la vería un visitante">👁 Ver como visitante</button>
                <span className="blked-count">{bloques.length} bloque(s)</span>
            </div>

            {menuTpl && (
                <div className="blked-panel">
                    <div className="blked-panel-head">
                        <span className="blked-panel-title">Elige una plantilla</span>
                        <button type="button" className="blked-panel-close" onClick={() => setMenuTpl(false)}>Cerrar ✕</button>
                    </div>
                    <div className="blked-tpl-grid">
                        {PLANTILLAS.map(t => (
                            <div key={t.id} className="blked-tpl-card">
                                <div className="blked-tpl-top">
                                    <strong>{t.nombre}</strong>
                                    <span className="blked-tpl-badge">{t.bloques.length} bloque(s)</span>
                                </div>
                                <span className="blked-tpl-desc">{t.descripcion}</span>
                                <div className="blked-tpl-preview">
                                    {t.bloques.length > 0
                                        ? <div className="blked-tpl-preview-inner"><BlockRenderer bloques={t.bloques} /></div>
                                        : <div className="blked-tpl-preview-empty">Página en blanco</div>}
                                </div>
                                <div className="blked-tpl-actions">
                                    <button type="button" onClick={() => aplicarPlantilla(t, 'reemplazar')}>Usar (reemplaza contenido)</button>
                                    <button type="button" onClick={() => aplicarPlantilla(t, 'agregar')}>Añadir al final</button>
                                </div>
                            </div>
                        ))}
                    </div>

                    {plantillasExtra.length > 0 && (
                        <>
                            <div className="blked-panel-subtitle">Tus plantillas guardadas</div>
                            <div className="blked-tpl-grid">
                                {plantillasExtra.map(t => (
                                    <div key={`srv-${t.id}`} className="blked-tpl-card">
                                        <div className="blked-tpl-top">
                                            <strong>{t.nombre}</strong>
                                            <span className="blked-tpl-badge">{(t.bloques || []).length} bloque(s)</span>
                                        </div>
                                        <span className="blked-tpl-desc">{t.descripcion}</span>
                                        <div className="blked-tpl-preview">
                                            {(t.bloques || []).length > 0
                                                ? <div className="blked-tpl-preview-inner"><BlockRenderer bloques={t.bloques} /></div>
                                                : <div className="blked-tpl-preview-empty">Sin bloques</div>}
                                        </div>
                                        <div className="blked-tpl-actions">
                                            <button type="button" onClick={() => aplicarPlantilla(t, 'reemplazar')}>Usar (reemplaza contenido)</button>
                                            <button type="button" onClick={() => aplicarPlantilla(t, 'agregar')}>Añadir al final</button>
                                            {onActualizarPlantilla && (
                                                <button type="button" onClick={() => editarPlantilla(t)}>✎ Editar</button>
                                            )}
                                            {onEliminarPlantilla && (
                                                <button type="button" className="danger" onClick={() => borrarPlantilla(t.id)}>Eliminar</button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </>
                    )}

                    {(onGuardarPlantilla || onActualizarPlantilla) && (
                        <div className="blked-tpl-save">
                            <div className="blked-panel-subtitle">
                                {editandoTplId ? 'Editar la plantilla (cambia el nombre o los bloques)' : 'Guardar el contenido actual como plantilla'}
                            </div>
                            <div className="blked-tpl-save-row">
                                <input
                                    type="text"
                                    placeholder="Nombre de la plantilla (ej. Noticia de evento)"
                                    value={nombreTpl}
                                    onChange={e => setNombreTpl(e.target.value)}
                                />
                                <input
                                    type="text"
                                    placeholder="Descripción breve (opcional)"
                                    value={descTpl}
                                    onChange={e => setDescTpl(e.target.value)}
                                />
                                <button type="button" className="blked-btn primary" onClick={guardarComoPlantilla}>
                                    {editandoTplId ? '💾 Actualizar plantilla' : '💾 Guardar plantilla'}
                                </button>
                                {editandoTplId && (
                                    <button type="button" className="blked-btn" onClick={cancelarEdicionPlantilla}>Cancelar</button>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {menuAdd && (
                <div className="blked-panel">
                    <div className="blked-panel-head">
                        <span className="blked-panel-title">Agregar un bloque</span>
                        <button type="button" className="blked-panel-close" onClick={() => setMenuAdd(false)}>Cerrar ✕</button>
                    </div>
                    <div className="blked-panel-subtitle">Básicos</div>
                    <div className="blked-grid">
                        {tiposDisponibles.filter(t => t.grupo === 'basico').map(t => (
                            <button key={t.tipo} type="button" className="blked-chip" onClick={() => agregar(t.tipo)}><span className="blked-ico">{t.icono}</span>{t.nombre}</button>
                        ))}
                    </div>
                    <div className="blked-panel-subtitle">Avanzados</div>
                    <div className="blked-grid">
                        {tiposDisponibles.filter(t => t.grupo === 'avanzado').map(t => (
                            <button key={t.tipo} type="button" className="blked-chip" onClick={() => agregar(t.tipo)}><span className="blked-ico">{t.icono}</span>{t.nombre}</button>
                        ))}
                    </div>
                </div>
            )}

            {bloques.length === 0 ? (
                <div className="blked-empty">
                    <p>Esta página aún no tiene bloques.</p>
                    <p>Usa <strong>Agregar bloque</strong> o una <strong>Plantilla</strong> para empezar.</p>
                </div>
            ) : (
                <div className="blked-body">
                    <div className="blked-list">
                        {bloques.map((b, i) => (
                            <div key={b.id || i} className={`blked-item ${i === sel ? 'sel' : ''}`}>
                                <button type="button" className="blked-item-main" onClick={() => setSel(i)}>
                                    <span className="blked-ico">{(TIPOS_BLOQUE.find(t => t.tipo === b.tipo) || {}).icono || '•'}</span>
                                    <span className="blked-item-name">{nombreTipo(b.tipo)}</span>
                                </button>
                                <div className="blked-item-actions">
                                    <button type="button" title="Subir" onClick={() => mover(i, -1)}>↑</button>
                                    <button type="button" title="Bajar" onClick={() => mover(i, 1)}>↓</button>
                                    <button type="button" title="Duplicar" onClick={() => duplicar(i)}>⧉</button>
                                    <button type="button" title="Eliminar" className="danger" onClick={() => eliminar(i)}>🗑</button>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="blked-edit">
                        {sel >= 0 && bloques[sel] ? (
                            <>
                                <div className="blked-edit-head">Editar: <strong>{nombreTipo(bloques[sel].tipo)}</strong></div>
                                <BlockForm tipo={bloques[sel].tipo} datos={bloques[sel].datos} onChange={(datos) => actualizarDatos(sel, datos)} subirImagen={subirImagen} />
                                <div className="blked-edit-preview">
                                    <div className="blked-edit-preview-title">Vista previa de este bloque</div>
                                    <div className="blked-edit-preview-body">
                                        <BlockRenderer bloques={[bloques[sel]]} />
                                    </div>
                                </div>
                            </>
                        ) : (
                            <p className="bf-hint">Selecciona un bloque para editar su contenido.</p>
                        )}
                    </div>
                </div>
            )}

            {bloques.length > 0 && verVisitante && (
                <div className="blked-preview-live">
                    <div className="blked-preview-live-head">
                        <span>👁 Vista como visitante</span>
                        <button type="button" className="blked-btn" onClick={() => setVerVisitante(false)}>Cerrar ✕</button>
                    </div>
                    <div className="blked-preview-live-body">
                        <BlockRenderer bloques={bloques} />
                    </div>
                </div>
            )}
        </div>
    );
}
