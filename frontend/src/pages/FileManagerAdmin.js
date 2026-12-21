import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import filesService from '../services/api/files.service';
import API_URL from '../config';
import {
    Folder, FolderPlus, FileText, Upload, Pencil, Trash2, Search,
    RefreshCw, Replace, ChevronRight, Home, X, Download, FolderTree
} from 'lucide-react';
import './FileManagerAdmin.css';

const fmtTamano = (b) => {
    if (b == null) return '';
    const u = ['B', 'KB', 'MB', 'GB'];
    let n = b, i = 0;
    while (n >= 1024 && i < u.length - 1) { n /= 1024; i++; }
    return `${n.toFixed(i ? 1 : 0)} ${u[i]}`;
};
const fmtFecha = (s) => (s ? new Date(s).toLocaleString('es-CO') : '');

const FileManagerAdmin = () => {
    const { isSuperuser } = useAuth();
    const [ruta, setRuta] = useState('');
    const [data, setData] = useState({ carpetas: [], archivos: [] });
    const [arbol, setArbol] = useState([]);
    const [cargando, setCargando] = useState(false);
    const [q, setQ] = useState('');
    const [resultados, setResultados] = useState(null);
    const [msg, setMsg] = useState(null);
    const inputRef = useRef(null);
    const modoRef = useRef('subir');
    const objetivoRef = useRef(null);

    const aviso = (tipo, texto) => { setMsg({ tipo, texto }); setTimeout(() => setMsg(null), 4500); };

    const cargar = useCallback(async (r) => {
        setCargando(true);
        try {
            const { data } = await filesService.listar(r);
            setData({ carpetas: data.carpetas || [], archivos: data.archivos || [] });
            setRuta(data.ruta || '');
        } catch (e) { aviso('error', e.message); }
        finally { setCargando(false); }
    }, []);

    const cargarArbol = useCallback(async () => {
        try { const { data } = await filesService.arbol(); setArbol(data || []); } catch (e) { /* silencioso */ }
    }, []);

    useEffect(() => { cargar(''); cargarArbol(); }, [cargar, cargarArbol]);

    const irA = (r) => { setResultados(null); setQ(''); cargar(r); };

    useEffect(() => {
        if (!q.trim()) { setResultados(null); return; }
        const t = setTimeout(async () => {
            try { const { data } = await filesService.buscar(q.trim()); setResultados(data || []); }
            catch (e) { aviso('error', e.message); }
        }, 300);
        return () => clearTimeout(t);
    }, [q]);

    const nuevaCarpeta = async () => {
        const nombre = window.prompt('Nombre de la nueva carpeta:');
        if (!nombre) return;
        try { await filesService.crearCarpeta(ruta, nombre); aviso('ok', 'Carpeta creada'); cargar(ruta); cargarArbol(); }
        catch (e) { aviso('error', e.message); }
    };

    const pedirSubir = () => { modoRef.current = 'subir'; objetivoRef.current = null; inputRef.current.value = ''; inputRef.current.click(); };
    const pedirReemplazar = (item) => { modoRef.current = 'reemplazar'; objetivoRef.current = item.ruta; inputRef.current.value = ''; inputRef.current.click(); };

    const onArchivo = async (e) => {
        const files = Array.from(e.target.files || []);
        if (!files.length) return;
        try {
            if (modoRef.current === 'reemplazar') {
                await filesService.reemplazar(objetivoRef.current, files[0]);
                aviso('ok', 'Archivo reemplazado (los enlaces siguen válidos)');
            } else {
                for (const f of files) { await filesService.subir(ruta, f); }
                aviso('ok', files.length > 1 ? `${files.length} archivos subidos` : 'Archivo subido');
            }
            cargar(ruta); cargarArbol();
        } catch (err) { aviso('error', err.message); }
        e.target.value = '';
    };

    const renombrar = async (item) => {
        const nuevo = window.prompt('Nuevo nombre:', item.nombre);
        if (!nuevo || nuevo === item.nombre) return;
        try {
            const { data } = await filesService.renombrar(item.ruta, nuevo);
            aviso('ok', `Renombrado. Enlaces actualizados: ${data.referencias_actualizadas || 0}`);
            cargar(ruta); cargarArbol();
        } catch (e) { aviso('error', e.message); }
    };

    const eliminar = async (item) => {
        if (!window.confirm(`¿Eliminar "${item.nombre}"?${item.tipo === 'carpeta' ? ' (se elimina con su contenido)' : ''}`)) return;
        try {
            await filesService.eliminar(item.ruta, false);
            aviso('ok', 'Eliminado'); cargar(ruta); cargarArbol();
        } catch (e) {
            if (e.status === 409) {
                const refs = e.response?.data?.referencias || [];
                const detalle = refs.map(r => `- ${r.tabla}.${r.columna} (${r.n})`).join('\n');
                if (window.confirm(`Este archivo está REFERENCIADO en el contenido de la intranet:\n${detalle}\n\n¿Eliminar de todas formas? Los enlaces quedarán roto.`)) {
                    try { await filesService.eliminar(item.ruta, true); aviso('ok', 'Eliminado (forzado)'); cargar(ruta); cargarArbol(); }
                    catch (e2) { aviso('error', e2.message); }
                }
            } else { aviso('error', e.message); }
        }
    };

    if (!isSuperuser || !isSuperuser()) {
        return <div className="fm-container"><p>Acceso restringido al Superusuario.</p></div>;
    }

    const volverArriba = () => {
        const i = ruta.lastIndexOf('/');
        irA(i >= 0 ? ruta.slice(0, i) : '');
    };

    return (
        <div className="fm-container">
            <div className="fm-header">
                <div className="fm-title">
                    <FolderTree size={26} />
                    <h1>Gestor de Archivos</h1>
                </div>
                <div className="fm-toolbar">
                    <div className="fm-search">
                        <Search size={16} />
                        <input
                            type="text"
                            placeholder="Buscar archivo por nombre…"
                            value={q}
                            onChange={e => setQ(e.target.value)}
                        />
                        {q && <button className="fm-icon-btn" onClick={() => setQ('')} title="Limpiar"><X size={14} /></button>}
                    </div>
                    <button className="fm-btn" onClick={pedirSubir}><Upload size={16} /> Subir</button>
                    <button className="fm-btn" onClick={nuevaCarpeta}><FolderPlus size={16} /> Nueva carpeta</button>
                    <button className="fm-icon-btn" onClick={() => { cargar(ruta); cargarArbol(); }} title="Refrescar"><RefreshCw size={16} /></button>
                </div>
            </div>

            {msg && <div className={`fm-toast ${msg.tipo}`}>{msg.texto}</div>}

            <div className="fm-body">
                <aside className="fm-tree">
                    <div className={`fm-tree-item ${ruta === '' ? 'active' : ''}`} onClick={() => irA('')}>
                        <Home size={15} /> Raíz (uploads)
                    </div>
                    {arbol.map((d) => (
                        <div
                            key={d.ruta}
                            className={`fm-tree-item ${ruta === d.ruta ? 'active' : ''}`}
                            style={{ paddingLeft: `${12 + d.nivel * 14}px` }}
                            onClick={() => irA(d.ruta)}
                        >
                            <Folder size={15} /> {d.nombre}
                        </div>
                    ))}
                </aside>

                <section className="fm-main">
                    <div className="fm-breadcrumb">
                        <span onClick={() => irA('')} className="fm-crumb"><Home size={14} /> uploads</span>
                        {ruta.split('/').filter(Boolean).map((seg, i, arr) => {
                            const sub = arr.slice(0, i + 1).join('/');
                            return (
                                <span key={sub}>
                                    <ChevronRight size={14} className="fm-crumb-sep" />
                                    <span className="fm-crumb" onClick={() => irA(sub)}>{seg}</span>
                                </span>
                            );
                        })}
                    </div>

                    {resultados !== null ? (
                        <div className="fm-results">
                            <h3>Resultados de búsqueda ({resultados.length})</h3>
                            {resultados.length === 0 && <p className="fm-empty">Sin resultados.</p>}
                            {resultados.map(item => (
                                <div className="fm-row" key={item.ruta}>
                                    <FileText size={16} className="fm-row-icon" />
                                    <span className="fm-row-name" title={item.ruta}>{item.nombre}</span>
                                    <span className="fm-row-dir">{item.ruta.slice(0, item.ruta.lastIndexOf('/'))}</span>
                                    <span className="fm-row-size">{fmtTamano(item.tamano)}</span>
                                    <div className="fm-row-actions">
                                        <a className="fm-icon-btn" href={`${API_URL}${item.url}`} target="_blank" rel="noopener noreferrer" title="Abrir"><Download size={15} /></a>
                                        <button className="fm-icon-btn" onClick={() => { irA(item.ruta.slice(0, item.ruta.lastIndexOf('/'))); }} title="Ir a la carpeta"><Folder size={15} /></button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <table className="fm-table">
                            <thead>
                                <tr><th>Nombre</th><th>Tamaño</th><th>Modificado</th><th className="fm-th-actions">Acciones</th></tr>
                            </thead>
                            <tbody>
                                {ruta !== '' && (
                                    <tr className="fm-row-up" onClick={volverArriba}>
                                        <td colSpan={4}><Folder size={16} /> ..</td>
                                    </tr>
                                )}
                                {data.carpetas.map(c => (
                                    <tr key={c.ruta}>
                                        <td className="fm-td-name" onClick={() => irA(c.ruta)}>
                                            <Folder size={16} className="fm-icon-folder" /> <strong>{c.nombre}</strong>
                                        </td>
                                        <td>—</td>
                                        <td>{fmtFecha(c.modificado)}</td>
                                        <td className="fm-td-actions">
                                            <button className="fm-icon-btn" onClick={() => renombrar(c)} title="Renombrar"><Pencil size={15} /></button>
                                            <button className="fm-icon-btn danger" onClick={() => eliminar(c)} title="Eliminar"><Trash2 size={15} /></button>
                                        </td>
                                    </tr>
                                ))}
                                {data.archivos.map(f => (
                                    <tr key={f.ruta}>
                                        <td className="fm-td-name">
                                            <FileText size={16} className="fm-row-icon" /> <a href={`${API_URL}${f.url}`} target="_blank" rel="noopener noreferrer">{f.nombre}</a>
                                        </td>
                                        <td>{fmtTamano(f.tamano)}</td>
                                        <td>{fmtFecha(f.modificado)}</td>
                                        <td className="fm-td-actions">
                                            <button className="fm-icon-btn" onClick={() => pedirReemplazar(f)} title="Reemplazar por otro archivo"><Replace size={15} /></button>
                                            <button className="fm-icon-btn" onClick={() => renombrar(f)} title="Renombrar"><Pencil size={15} /></button>
                                            <button className="fm-icon-btn danger" onClick={() => eliminar(f)} title="Eliminar"><Trash2 size={15} /></button>
                                        </td>
                                    </tr>
                                ))}
                                {data.carpetas.length === 0 && data.archivos.length === 0 && (
                                    <tr><td colSpan={4} className="fm-empty">Carpeta vacía.</td></tr>
                                )}
                            </tbody>
                        </table>
                    )}
                    {cargando && <div className="fm-loading">Cargando…</div>}
                </section>
            </div>

            <input ref={inputRef} type="file" style={{ display: 'none' }} onChange={onArchivo} multiple />
        </div>
    );
};

export default FileManagerAdmin;
