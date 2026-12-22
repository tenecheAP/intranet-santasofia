import React, { useCallback, useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { useAuth } from '../../context/AuthContext';
import seccionesService from '../../services/api/secciones.service';
import accesosService from '../../services/api/accesos.service';
import configService from '../../services/api/config.service';
import AccesosRapidos from '../Home/AccesosRapidos';
import './RailLeft.css';

// Destinos por defecto (mismos que el Inicio) cuando el usuario no tiene favoritos.
const DEFAULT_ACCESOS = [
    { titulo: 'Noticias', url: '/noticias', icono: '📰' },
    { titulo: 'Gestión Documental', url: '/documental', icono: '📁' },
    { titulo: 'Directorio Telefónico', url: '/institucional/directorio', icono: '☎️' },
    { titulo: 'Mesa de Ayuda', url: '/mesa-de-ayuda', icono: '🛠️' },
    { titulo: 'Sistemas', url: '/sistemas', icono: '💻' },
    { titulo: 'Indicadores', url: '/indicadores', icono: '📊' },
];

const esExterno = (u) => /^https?:\/\//i.test(u || '');

/**
 * Panel lateral IZQUIERDO (persistente): accesos rápidos del usuario + navegación
 * por secciones. Colapsable (se recuerda en localStorage). En pantallas angostas
 * se oculta por CSS. La edición de favoritos se abre aquí (✏️), ya no en el Inicio.
 */
export default function RailLeft() {
    const { user } = useAuth();
    const [secciones, setSecciones] = useState([]);
    const [accesos, setAccesos] = useState(DEFAULT_ACCESOS);
    const [globalAccesos, setGlobalAccesos] = useState(null);
    const [editAccesos, setEditAccesos] = useState(false);
    const [oculto, setOculto] = useState(() => {
        try { return localStorage.getItem('rail_left_oculto') === '1'; } catch (e) { return false; }
    });

    useEffect(() => {
        seccionesService.getMenu()
            .then(d => { if (Array.isArray(d)) setSecciones(d); })
            .catch(() => {});
    }, []);

    // Lista GLOBAL de accesos rápidos (administrable por el admin en /admin/configuracion).
    useEffect(() => {
        configService.getConfig('accesos_rapidos')
            .then(d => { if (d && Array.isArray(d.items) && d.items.length) setGlobalAccesos(d.items); })
            .catch(() => {});
    }, []);

    const cargarAccesos = useCallback(() => {
        const respaldo = (globalAccesos && globalAccesos.length) ? globalAccesos : DEFAULT_ACCESOS;
        if (!user) { setAccesos(respaldo); return; }
        accesosService.getMisAccesos()
            .then(d => setAccesos(Array.isArray(d) && d.length ? d : respaldo))
            .catch(() => setAccesos(respaldo));
    }, [user, globalAccesos]);

    useEffect(() => { cargarAccesos(); }, [cargarAccesos]);

    const toggle = () => setOculto(o => {
        const n = !o;
        try { localStorage.setItem('rail_left_oculto', n ? '1' : '0'); } catch (e) {}
        return n;
    });

    const cerrarEditor = () => { setEditAccesos(false); cargarAccesos(); };

    if (oculto) {
        return (
            <aside className="rail rail-left rail-collapsed">
                <button type="button" className="rail-toggle" onClick={toggle} title="Mostrar panel lateral" aria-label="Mostrar panel lateral">»</button>
            </aside>
        );
    }

    return (
        <aside className="rail rail-left">
            <div className="rail-head">
                <span className="rail-head-title">Panel</span>
                <button type="button" className="rail-toggle" onClick={toggle} title="Ocultar panel lateral" aria-label="Ocultar panel lateral">«</button>
            </div>

            <section className="rail-section">
                <div className="rail-sec-head">
                    <h3 className="rail-title">Accesos rápidos</h3>
                    {user && (
                        <button type="button" className="rail-edit" onClick={() => setEditAccesos(true)} title="Personalizar accesos rápidos">✏️</button>
                    )}
                </div>
                <ul className="rail-list">
                    {accesos.map(a => (
                        <li key={a.url}>
                            {esExterno(a.url)
                                ? <a href={a.url} target="_blank" rel="noopener noreferrer"><span className="rail-ico">{a.icono || '🔗'}</span><span className="rail-txt">{a.titulo}</span></a>
                                : <NavLink to={a.url}><span className="rail-ico">{a.icono || '🔗'}</span><span className="rail-txt">{a.titulo}</span></NavLink>}
                        </li>
                    ))}
                </ul>
            </section>

            {secciones.length > 0 && (
                <section className="rail-section">
                    <h3 className="rail-title">Navegación</h3>
                    {secciones.map(s => (
                        <div key={s.id} className="rail-nav-sec">
                            <span className="rail-nav-secname">{s.nombre}</span>
                            <ul className="rail-list rail-nav-items">
                                {(s.items || []).map(it => (
                                    <li key={it.id}>
                                        {esExterno(it.url)
                                            ? <a href={it.url} target="_blank" rel="noopener noreferrer"><span className="rail-txt">{it.titulo}</span></a>
                                            : <NavLink to={it.url}><span className="rail-txt">{it.titulo}</span></NavLink>}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </section>
            )}

            {editAccesos && createPortal(
                <div className="rail-modal-overlay" onClick={cerrarEditor}>
                    <div className="rail-modal-box" onClick={e => e.stopPropagation()}>
                        <button type="button" className="rail-modal-close" onClick={cerrarEditor} aria-label="Cerrar">✕</button>
                        <AccesosRapidos />
                    </div>
                </div>,
                document.body
            )}
        </aside>
    );
}
