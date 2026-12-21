import React, { useRef, useEffect, useState } from 'react';
import { uploadMedia } from '../../services/api/pages.service';
import { TIPOS_BLOQUE, bloqueVacio } from './templates';

const nombreTipo = (tipo) => (TIPOS_BLOQUE.find(t => t.tipo === tipo) || {}).nombre || tipo;
const newId = () => 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

/* Mini editor de texto enriquecido (evita que el usuario escriba HTML) */
function MiniRichText({ value, onChange, placeholder }) {
    const ref = useRef(null);
    const internal = useRef(false);
    useEffect(() => {
        if (ref.current && !internal.current && ref.current.innerHTML !== (value || '')) {
            ref.current.innerHTML = value || '';
        }
        internal.current = false;
    }, [value]);
    const exec = (cmd, val) => {
        document.execCommand(cmd, false, val || null);
        ref.current.focus();
        internal.current = true;
        onChange(ref.current.innerHTML);
    };
    const onIn = () => { internal.current = true; onChange(ref.current.innerHTML); };
    const B = ({ c, v, children, t }) => (
        <button type="button" title={t} onMouseDown={e => { e.preventDefault(); exec(c, v); }}>{children}</button>
    );
    return (
        <div className="mini-rich">
            <div className="mini-rich-tb">
                <B c="bold" t="Negrita"><b>B</b></B>
                <B c="italic" t="Cursiva"><i>I</i></B>
                <B c="underline" t="Subrayado"><u>U</u></B>
                <B c="formatBlock" v="h3" t="Título">H</B>
                <B c="insertUnorderedList" t="Lista">• Lista</B>
                <B c="insertOrderedList" t="Lista numerada">1. Lista</B>
                <B c="createLink" t="Enlace" >🔗</B>
            </div>
            <div
                ref={ref}
                className="mini-rich-area"
                contentEditable
                suppressContentEditableWarning
                onInput={onIn}
                onBlur={onIn}
                data-ph={placeholder || 'Escribe aquí…'}
            />
        </div>
    );
}

function UpImg({ value, onChange, subirImagen }) {
    const inputRef = useRef(null);
    const [busy, setBusy] = React.useState(false);
    const subirArchivo = subirImagen || uploadMedia;
    const subir = async (file) => {
        if (!file) return;
        setBusy(true);
        try {
            const r = await subirArchivo(file);
            onChange(r.url);
        } catch (e) {
            alert('No se pudo subir la imagen: ' + (e.message || ''));
        } finally {
            setBusy(false);
        }
    };
    return (
        <div className="bf-img">
            <input type="text" value={value || ''} onChange={e => onChange(e.target.value)} placeholder="URL de la imagen (/uploads/pages/… o https://…)" />
            <button type="button" className="bf-btn" onClick={() => inputRef.current.click()} disabled={busy}>{busy ? '…' : 'Subir'}</button>
            <input ref={inputRef} type="file" accept="image/*" hidden onChange={e => subir(e.target.files[0])} />
        </div>
    );
}

const L = ({ children }) => <label className="bf-label">{children}</label>;

// Formulario de edición según el tipo de bloque.
export default function BlockForm({ tipo, datos, onChange, subirImagen }) {
    const d = datos || {};
    const set = (patch) => onChange({ ...d, ...patch });
    const [nuevoSub, setNuevoSub] = useState('texto'); // tipo de bloque a agregar como subsección

    switch (tipo) {
        case 'encabezado':
            return (
                <div className="bf">
                    <L>Nivel</L>
                    <select value={d.nivel || 2} onChange={e => set({ nivel: parseInt(e.target.value, 10) })}>
                        <option value={1}>Título grande (H1)</option>
                        <option value={2}>Título (H2)</option>
                        <option value={3}>Subtítulo (H3)</option>
                    </select>
                    <L>Texto del título</L>
                    <input value={d.texto || ''} onChange={e => set({ texto: e.target.value })} />
                </div>
            );
        case 'texto':
            return (<div className="bf"><L>Contenido</L><MiniRichText value={d.html} onChange={h => set({ html: h })} /></div>);
        case 'lista':
            return (
                <div className="bf">
                    <L>Estilo</L>
                    <select value={d.estilo || 'ul'} onChange={e => set({ estilo: e.target.value })}>
                        <option value="ul">Viñetas</option><option value="ol">Numerada</option>
                    </select>
                    <L>Elementos</L>
                    {(d.items || []).map((it, i) => (
                        <div key={i} className="bf-row">
                            <input value={it} onChange={e => { const items = [...d.items]; items[i] = e.target.value; set({ items }); }} />
                            <button type="button" className="bf-del" onClick={() => set({ items: d.items.filter((_, j) => j !== i) })}>✕</button>
                        </div>
                    ))}
                    <button type="button" className="bf-btn" onClick={() => set({ items: [...(d.items || []), ''] })}>+ Agregar elemento</button>
                </div>
            );
        case 'enlace':
            return (
                <div className="bf">
                    <L>Texto</L><input value={d.texto || ''} onChange={e => set({ texto: e.target.value })} />
                    <L>URL</L><input value={d.url || ''} onChange={e => set({ url: e.target.value })} placeholder="https:// o /ruta" />
                    <label className="bf-check"><input type="checkbox" checked={!!d.nuevo} onChange={e => set({ nuevo: e.target.checked })} /> Abrir en pestaña nueva</label>
                </div>
            );
        case 'aviso':
            return (
                <div className="bf">
                    <L>Tipo</L>
                    <select value={d.tipo || 'info'} onChange={e => set({ tipo: e.target.value })}>
                        <option value="info">Información</option><option value="exito">Éxito (verde)</option><option value="alerta">Alerta (naranja)</option>
                    </select>
                    <L>Título (opcional)</L><input value={d.titulo || ''} onChange={e => set({ titulo: e.target.value })} />
                    <L>Mensaje</L><MiniRichText value={d.html} onChange={h => set({ html: h })} />
                </div>
            );
        case 'imagen':
            return (
                <div className="bf">
                    <L>Imagen</L><UpImg value={d.url} onChange={u => set({ url: u })} subirImagen={subirImagen} />
                    <L>Texto alternativo (accesibilidad)</L><input value={d.alt || ''} onChange={e => set({ alt: e.target.value })} />
                    <L>Pie de foto (opcional)</L><input value={d.pie || ''} onChange={e => set({ pie: e.target.value })} />
                    <L>Ancho</L>
                    <select value={d.ancho || ''} onChange={e => set({ ancho: e.target.value })}>
                        <option value="">Completo</option><option value="75">75%</option><option value="50">50%</option><option value="25">25%</option>
                    </select>
                </div>
            );
        case 'divisor': return <div className="bf"><p className="bf-hint">Línea separadora. No tiene opciones.</p></div>;
        case 'tabla': {
            const cols = d.columnas || ['', ''];
            const filas = d.filas || [['', '']];
            return (
                <div className="bf">
                    <L>Columnas (encabezados)</L>
                    <div className="bf-row">
                        {cols.map((c, i) => (
                            <input key={i} value={c} placeholder={`Col ${i + 1}`}
                                onChange={e => { const n = [...cols]; n[i] = e.target.value; const nf = filas.map(f => { const g = [...f]; g[i] = g[i] || ''; return g; }); set({ columnas: n, filas: nf }); }} />
                        ))}
                        <button type="button" className="bf-del" title="Quitar columna" onClick={() => { if (cols.length <= 1) return; const n = cols.slice(0, -1); set({ columnas: n, filas: filas.map(f => f.slice(0, -1)) }); }}>−Col</button>
                        <button type="button" className="bf-del" title="Añadir columna" onClick={() => set({ columnas: [...cols, 'Nueva'], filas: filas.map(f => [...f, '']) })}>+Col</button>
                    </div>
                    <L>Filas</L>
                    {filas.map((f, r) => (
                        <div key={r} className="bf-row">
                            {cols.map((_, c) => (
                                <input key={c} value={f[c] || ''} onChange={e => { const nf = filas.map((x, i) => i === r ? [...x] : x); nf[r][c] = e.target.value; set({ filas: nf }); }} />
                            ))}
                            <button type="button" className="bf-del" onClick={() => set({ filas: filas.filter((_, i) => i !== r) })}>✕</button>
                        </div>
                    ))}
                    <button type="button" className="bf-btn" onClick={() => set({ filas: [...filas, cols.map(() => '')] })}>+ Agregar fila</button>
                </div>
            );
        }
        case 'galeria': {
            const imgs = d.imagenes || [];
            return (
                <div className="bf">
                    <L>Columnas</L>
                    <select value={d.columnas || 3} onChange={e => set({ columnas: parseInt(e.target.value, 10) })}>
                        <option value={2}>2</option><option value={3}>3</option><option value={4}>4</option>
                    </select>
                    <L>Imágenes</L>
                    {imgs.map((im, i) => (
                        <div key={i} className="bf-card">
                            <UpImg value={im.url} onChange={u => { const n = [...imgs]; n[i] = { ...n[i], url: u }; set({ imagenes: n }); }} subirImagen={subirImagen} />
                            <input value={im.pie || ''} placeholder="Pie de foto" onChange={e => { const n = [...imgs]; n[i] = { ...n[i], pie: e.target.value }; set({ imagenes: n }); }} />
                            <button type="button" className="bf-del" onClick={() => set({ imagenes: imgs.filter((_, j) => j !== i) })}>Quitar imagen</button>
                        </div>
                    ))}
                    <button type="button" className="bf-btn" onClick={() => set({ imagenes: [...imgs, { url: '', alt: '', pie: '' }] })}>+ Agregar imagen</button>
                </div>
            );
        }
        case 'slider': {
            const slides = d.slides || [];
            return (
                <div className="bf">
                    <label className="bf-check"><input type="checkbox" checked={!!d.autoplay} onChange={e => set({ autoplay: e.target.checked })} /> Reproducción automática</label>
                    <L>Diapositivas</L>
                    {slides.map((s, i) => (
                        <div key={i} className="bf-card">
                            <UpImg value={s.url} onChange={u => { const n = [...slides]; n[i] = { ...n[i], url: u }; set({ slides: n }); }} subirImagen={subirImagen} />
                            <input value={s.titulo || ''} placeholder="Título" onChange={e => { const n = [...slides]; n[i] = { ...n[i], titulo: e.target.value }; set({ slides: n }); }} />
                            <input value={s.texto || ''} placeholder="Texto" onChange={e => { const n = [...slides]; n[i] = { ...n[i], texto: e.target.value }; set({ slides: n }); }} />
                            <input value={s.enlace || ''} placeholder="Enlace (opcional)" onChange={e => { const n = [...slides]; n[i] = { ...n[i], enlace: e.target.value }; set({ slides: n }); }} />
                            <button type="button" className="bf-del" onClick={() => set({ slides: slides.filter((_, j) => j !== i) })}>Quitar slide</button>
                        </div>
                    ))}
                    <button type="button" className="bf-btn" onClick={() => set({ slides: [...slides, { url: '', titulo: '', texto: '', enlace: '' }] })}>+ Agregar slide</button>
                </div>
            );
        }
        case 'acordeon': {
            const items = d.items || [];
            return (
                <div className="bf">
                    <L>Preguntas</L>
                    {items.map((it, i) => (
                        <div key={i} className="bf-card">
                            <input value={it.titulo || ''} placeholder="Pregunta" onChange={e => { const n = [...items]; n[i] = { ...n[i], titulo: e.target.value }; set({ items: n }); }} />
                            <MiniRichText value={it.html} onChange={h => { const n = [...items]; n[i] = { ...n[i], html: h }; set({ items: n }); }} />
                            <button type="button" className="bf-del" onClick={() => set({ items: items.filter((_, j) => j !== i) })}>Quitar</button>
                        </div>
                    ))}
                    <button type="button" className="bf-btn" onClick={() => set({ items: [...items, { titulo: '', html: '' }] })}>+ Agregar pregunta</button>
                </div>
            );
        }
        case 'columnas':
            return (
                <div className="bf">
                    <L>Número de columnas</L>
                    <select value={d.n || 2} onChange={e => {
                        const n = parseInt(e.target.value, 10);
                        const cols = d.columnas || [];
                        const next = Array.from({ length: n }, (_, i) => cols[i] || []);
                        set({ n, columnas: next });
                    }}>
                        <option value={2}>2 columnas</option><option value={3}>3 columnas</option>
                    </select>
                    <p className="bf-hint">Cada columna puede contener bloques. Para simplificar, edita el contenido de cada columna en el modo avanzado o duplica un bloque dentro de la columna.</p>
                </div>
            );
        case 'seccion': {
            const subs = Array.isArray(d.bloques) ? d.bloques : [];
            const tipos = TIPOS_BLOQUE.filter(t => t.tipo !== 'seccion' && t.tipo !== 'html');
            const setSubs = (arr) => set({ bloques: arr });
            return (
                <div className="bf">
                    <L>Título de la sección</L>
                    <input value={d.titulo || ''} onChange={e => set({ titulo: e.target.value })} placeholder="Título de la sección" />
                    <L>Nivel del título</L>
                    <select value={d.nivel || 2} onChange={e => set({ nivel: parseInt(e.target.value, 10) })}>
                        <option value={2}>Título (H2)</option><option value={3}>Subtítulo (H3)</option>
                    </select>
                    <label className="bf-check"><input type="checkbox" checked={d.abierto !== false} onChange={e => set({ abierto: e.target.checked })} /> Mostrar el contenido abierto (si no, plegado)</label>

                    <L>Subsecciones (contenido dentro de la sección)</L>
                    {subs.length === 0 && <p className="bf-hint">Aún no hay subsecciones. Agrega contenido abajo.</p>}
                    {subs.map((sb, i) => (
                        <div key={sb.id || i} className="bf-subbloque">
                            <div className="bf-subbloque-head">
                                <span className="bf-subbloque-tipo">{nombreTipo(sb.tipo)}</span>
                                <div className="bf-subbloque-acc">
                                    <button type="button" className="bf-del" title="Subir" onClick={() => { if (i === 0) return; const a = [...subs]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; setSubs(a); }}>↑</button>
                                    <button type="button" className="bf-del" title="Bajar" onClick={() => { if (i === subs.length - 1) return; const a = [...subs]; [a[i + 1], a[i]] = [a[i], a[i + 1]]; setSubs(a); }}>↓</button>
                                    <button type="button" className="bf-del" title="Quitar subsección" onClick={() => setSubs(subs.filter((_, j) => j !== i))}>✕</button>
                                </div>
                            </div>
                            <BlockForm
                                tipo={sb.tipo}
                                datos={sb.datos}
                                subirImagen={subirImagen}
                                onChange={(nd) => setSubs(subs.map((x, k) => k === i ? { ...x, datos: nd } : x))}
                            />
                        </div>
                    ))}
                    <div className="bf-row">
                        <select value={nuevoSub} onChange={e => setNuevoSub(e.target.value)}>
                            {tipos.map(t => <option key={t.tipo} value={t.tipo}>{t.nombre}</option>)}
                        </select>
                        <button type="button" className="bf-btn" onClick={() => setSubs([...subs, { ...bloqueVacio(nuevoSub), id: newId() }])}>+ Agregar subsección</button>
                    </div>
                </div>
            );
        }
        case 'video':
            return (<div className="bf"><L>URL del video (YouTube o .mp4)</L><input value={d.url || ''} onChange={e => set({ url: e.target.value })} placeholder="https://youtube.com/watch?v=…" /></div>);
        case 'cita':
            return (<div className="bf"><L>Texto de la cita</L><MiniRichText value={d.html} onChange={h => set({ html: h })} /><L>Autor (opcional)</L><input value={d.autor || ''} onChange={e => set({ autor: e.target.value })} /></div>);
        case 'html':
            return (<div className="bf"><L>Código HTML (avanzado)</L><textarea rows={6} value={d.codigo || ''} onChange={e => set({ codigo: e.target.value })} /></div>);
        default:
            return <p className="bf-hint">Tipo de bloque no reconocido.</p>;
    }
}
