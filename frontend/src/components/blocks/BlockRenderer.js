import React, { useState, useEffect } from 'react';
import API_URL from '../../config';
import './BlockRenderer.css';

const media = (u) => {
    if (!u) return '';
    if (/^https?:\/\//i.test(u)) return u;
    if (u.startsWith('/uploads')) return `${API_URL}${u}`;
    return u;
};

/* ---------- Bloques básicos ---------- */
function Encabezado({ d }) {
    const nivel = Math.min(3, Math.max(1, parseInt(d.nivel, 10) || 2));
    const Tag = `h${nivel}`;
    return <Tag className="blk-encabezado">{d.texto}</Tag>;
}
function Texto({ d }) {
    return <div className="blk-texto" dangerouslySetInnerHTML={{ __html: d.html || '' }} />;
}
function Lista({ d }) {
    const Tag = d.estilo === 'ol' ? 'ol' : 'ul';
    return (
        <Tag className="blk-lista">
            {(d.items || []).map((it, i) => <li key={i}>{it}</li>)}
        </Tag>
    );
}
function Enlace({ d }) {
    return (
        <p className="blk-enlace">
            <a href={media(d.url) || '#'} target={d.nuevo ? '_blank' : undefined} rel="noopener noreferrer">
                {d.texto || d.url}
            </a>
        </p>
    );
}
function Aviso({ d }) {
    return (
        <div className={`blk-aviso blk-aviso-${d.tipo || 'info'}`}>
            {d.titulo && <strong className="blk-aviso-titulo">{d.titulo}</strong>}
            <div dangerouslySetInnerHTML={{ __html: d.html || '' }} />
        </div>
    );
}
function Imagen({ d }) {
    if (!d.url) return null;
    return (
        <figure className={`blk-imagen ${d.ancho ? 'blk-ancho-' + d.ancho : ''}`}>
            <img src={media(d.url)} alt={d.alt || ''} loading="lazy" />
            {d.pie && <figcaption>{d.pie}</figcaption>}
        </figure>
    );
}
function Divisor() {
    return <hr className="blk-divisor" />;
}

/* ---------- Bloques avanzados ---------- */
function Tabla({ d }) {
    const cols = d.columnas || [];
    const filas = d.filas || [];
    if (cols.length === 0 && filas.length === 0) return null;
    return (
        <div className="blk-tabla-wrap">
            <table className="blk-tabla">
                {cols.length > 0 && (
                    <thead>
                        <tr>{cols.map((c, i) => <th key={i}>{c}</th>)}</tr>
                    </thead>
                )}
                <tbody>
                    {filas.map((f, r) => (
                        <tr key={r}>{(f || []).map((c, i) => <td key={i}>{c}</td>)}</tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
function Galeria({ d }) {
    const imgs = d.imagenes || [];
    if (imgs.length === 0) return null;
    return (
        <div className="blk-galeria" style={{ gridTemplateColumns: `repeat(${d.columnas || 3}, 1fr)` }}>
            {imgs.map((im, i) => (
                <figure key={i} className="blk-galeria-item">
                    <img src={media(im.url)} alt={im.alt || ''} loading="lazy" />
                    {im.pie && <figcaption>{im.pie}</figcaption>}
                </figure>
            ))}
        </div>
    );
}
function Slider({ d }) {
    const slides = d.slides || [];
    const [idx, setIdx] = useState(0);
    useEffect(() => {
        if (!d.autoplay || slides.length <= 1) return;
        const t = setInterval(() => setIdx(i => (i + 1) % slides.length), 5000);
        return () => clearInterval(t);
    }, [d.autoplay, slides.length]);
    if (slides.length === 0) return null;
    const ir = (n) => setIdx((n + slides.length) % slides.length);
    return (
        <div className="blk-slider">
            <div className="blk-slider-viewport">
                {slides.map((s, i) => (
                    <div key={i} className={`blk-slide ${i === idx ? 'activa' : ''}`}>
                        {s.url && <img src={media(s.url)} alt={s.titulo || ''} />}
                        {(s.titulo || s.texto) && (
                            <div className="blk-slide-info">
                                {s.titulo && <h4>{s.titulo}</h4>}
                                {s.texto && <p>{s.texto}</p>}
                                {s.enlace && <a className="blk-slide-btn" href={media(s.enlace)}>Ver más</a>}
                            </div>
                        )}
                    </div>
                ))}
            </div>
            {slides.length > 1 && (
                <>
                    <button type="button" className="blk-slider-nav prev" onClick={() => ir(idx - 1)} aria-label="Anterior">‹</button>
                    <button type="button" className="blk-slider-nav next" onClick={() => ir(idx + 1)} aria-label="Siguiente">›</button>
                    <div className="blk-slider-dots">
                        {slides.map((_, i) => (
                            <button type="button" key={i} className={i === idx ? 'on' : ''} onClick={() => setIdx(i)} aria-label={`Ir al slide ${i + 1}`} />
                        ))}
                    </div>
                </>
            )}
        </div>
    );
}
function Acordeon({ d }) {
    const items = d.items || [];
    if (items.length === 0) return null;
    return (
        <div className="blk-acordeon">
            {items.map((it, i) => (
                <details key={i} className="blk-acordeon-item">
                    <summary>{it.titulo || `Ítem ${i + 1}`}</summary>
                    <div className="blk-acordeon-body" dangerouslySetInnerHTML={{ __html: it.html || '' }} />
                </details>
            ))}
        </div>
    );
}
function Columnas({ d }) {
    const cols = d.columnas || [];
    if (cols.length === 0) return null;
    return (
        <div className="blk-columnas" style={{ gridTemplateColumns: `repeat(${d.n || 2}, 1fr)` }}>
            {cols.map((colBloques, i) => (
                <div key={i} className="blk-columna">
                    <BlockRenderer bloques={colBloques} />
                </div>
            ))}
        </div>
    );
}
function Seccion({ d }) {
    const nivel = Math.min(3, Math.max(2, parseInt(d.nivel, 10) || 2));
    const Tag = `h${nivel}`;
    const bloques = d.bloques || [];
    return (
        <section className="blk-seccion">
            {d.titulo && <Tag className="blk-seccion-titulo">{d.titulo}</Tag>}
            {d.abierto === false
                ? <details className="blk-seccion-det"><summary>Desplegar contenido</summary><BlockRenderer bloques={bloques} /></details>
                : <BlockRenderer bloques={bloques} />}
        </section>
    );
}
function Video({ d }) {
    if (!d.url) return null;
    const yt = d.url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]+)/i);
    const src = yt ? `https://www.youtube.com/embed/${yt[1]}` : d.url;
    return (
        <div className="blk-video">
            <iframe src={src} title="Video" allowFullScreen loading="lazy" />
        </div>
    );
}
function Cita({ d }) {
    return (
        <blockquote className="blk-cita">
            <div dangerouslySetInnerHTML={{ __html: d.html || '' }} />
            {d.autor && <cite>— {d.autor}</cite>}
        </blockquote>
    );
}
function Html({ d }) {
    if (!d.codigo) return null;
    return <div className="blk-html" dangerouslySetInnerHTML={{ __html: d.codigo }} />;
}

const MAPA = {
    encabezado: Encabezado, texto: Texto, lista: Lista, enlace: Enlace, aviso: Aviso,
    imagen: Imagen, divisor: Divisor, tabla: Tabla, galeria: Galeria, slider: Slider,
    acordeon: Acordeon, columnas: Columnas, seccion: Seccion, video: Video, cita: Cita, html: Html
};

export default function BlockRenderer({ bloques }) {
    if (!Array.isArray(bloques) || bloques.length === 0) return null;
    return (
        <div className="blk-root">
            {bloques.map((b, i) => {
                const C = MAPA[b && b.tipo];
                if (!C) return null;
                return <C key={b.id || i} d={b.datos || {}} />;
            })}
        </div>
    );
}
