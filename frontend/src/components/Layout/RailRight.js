import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import newsService from '../../services/api/news.service';
import directoryService from '../../services/api/directory.service';
import './RailRight.css';

// Utilidades fijas (rutas que existen en App.js).
const UTILIDADES = [
    { titulo: 'Directorio telefónico', url: '/institucional/directorio', icono: '☎️' },
    { titulo: 'Gestión Documental', url: '/documental', icono: '📁' },
    { titulo: 'Indicadores', url: '/indicadores', icono: '📊' },
    { titulo: 'Sistemas', url: '/sistemas', icono: '💻' },
    { titulo: 'Mesa de ayuda', url: '/mesa-de-ayuda', icono: '🛠️' },
];

/**
 * Panel lateral DERECHO (contextual): índice de la página actual, buscador rápido
 * de extensiones, utilidades y avisos recientes. Se oculta por CSS en pantallas angostas.
 */
export default function RailRight() {
    const location = useLocation();
    const [indice, setIndice] = useState([]);
    const [avisos, setAvisos] = useState([]);
    const [q, setQ] = useState('');
    const [resExt, setResExt] = useState([]);

    // Índice "En esta página": encabezados (h2/h3) del contenido ya renderizado.
    useEffect(() => {
        setIndice([]);
        const t = setTimeout(() => {
            const cont = document.querySelector('.content-area');
            if (!cont) return;
            const hs = Array.from(cont.querySelectorAll('h2, h3')).slice(0, 20);
            const items = hs.map((h, i) => {
                if (!h.id) h.id = `rail-h-${i}`;
                return { id: h.id, texto: (h.textContent || '').trim(), nivel: h.tagName.toLowerCase() };
            }).filter(x => x.texto);
            setIndice(items);
        }, 500);
        return () => clearTimeout(t);
    }, [location.pathname, location.search]);

    // Avisos / noticias recientes.
    useEffect(() => {
        newsService.getDestacadas(4)
            .then(d => { if (Array.isArray(d)) setAvisos(d); })
            .catch(() => {});
    }, []);

    const buscarExt = async (val) => {
        setQ(val);
        const term = val.trim();
        if (term.length < 2) { setResExt([]); return; }
        try {
            const r = await directoryService.getAllDirectory({ q: term });
            setResExt(Array.isArray(r) ? r.slice(0, 6) : []);
        } catch (e) { setResExt([]); }
    };

    return (
        <aside className="rail rail-right">
            {indice.length > 0 && (
                <section className="rail-section">
                    <h3 className="rail-title">En esta página</h3>
                    <ul className="rail-list rail-index">
                        {indice.map(it => (
                            <li key={it.id}>
                                <a href={`#${it.id}`} className={`rail-idx rail-idx-${it.nivel}`}>{it.texto}</a>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            <section className="rail-section">
                <h3 className="rail-title">Buscar extensión</h3>
                <input
                    type="text"
                    className="rail-input"
                    placeholder="Nombre o extensión…"
                    value={q}
                    onChange={e => buscarExt(e.target.value)}
                />
                {resExt.length > 0 && (
                    <ul className="rail-list rail-ext">
                        {resExt.map((d, i) => (
                            <li key={d.id || i}>
                                <strong className="rail-ext-num">{d.extension || '—'}</strong>
                                <span className="rail-ext-txt">{d.departamento}{d.area ? ` · ${d.area}` : ''}</span>
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            <section className="rail-section">
                <h3 className="rail-title">Utilidades</h3>
                <ul className="rail-list">
                    {UTILIDADES.map(u => (
                        <li key={u.url}>
                            <Link to={u.url}><span className="rail-ico">{u.icono}</span><span className="rail-txt">{u.titulo}</span></Link>
                        </li>
                    ))}
                </ul>
            </section>

            {avisos.length > 0 && (
                <section className="rail-section">
                    <h3 className="rail-title">Avisos recientes</h3>
                    <ul className="rail-list rail-avisos">
                        {avisos.map(n => (
                            <li key={n.id}>
                                <Link to={`/noticias/${n.id}`}>{n.titulo}</Link>
                                {n.fecha_publicacion && (
                                    <span className="rail-fecha">{new Date(n.fecha_publicacion).toLocaleDateString('es-CO')}</span>
                                )}
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </aside>
    );
}
