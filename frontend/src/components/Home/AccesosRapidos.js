import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import sistemasService from '../../services/api/sistemas.service';
import accesosService from '../../services/api/accesos.service';
import configService from '../../services/api/config.service';
import './AccesosRapidos.css';

// Catálogo de destinos internos que el usuario puede fijar en su Inicio.
// Solo se incluyen rutas que existen en App.js.
const CATALOGO_INTERNO = [
    { titulo: 'Noticias', url: '/noticias', icono: '📰' },
    { titulo: 'Gestión Documental', url: '/documental', icono: '📁' },
    { titulo: 'Directorio Telefónico', url: '/institucional/directorio', icono: '☎️' },
    { titulo: 'Mesa de Ayuda', url: '/mesa-de-ayuda', icono: '🛠️' },
    { titulo: 'Sistemas', url: '/sistemas', icono: '💻' },
    { titulo: 'Indicadores', url: '/indicadores', icono: '📊' },
    { titulo: 'Mapa de Procesos', url: '/procesos/mapa', icono: '🗺️' },
    { titulo: 'Gestión de Calidad', url: '/procesos/calidad', icono: '✅' },
    { titulo: 'Seguridad del Paciente', url: '/procesos/seguridad-paciente', icono: '🛡️' },
    { titulo: 'Guías de Práctica Clínica', url: '/gpc', icono: '🩺' },
    { titulo: 'Protocolos', url: '/asistencial/protocolos', icono: '📋' },
    { titulo: 'Biomédica', url: '/asistencial/biomedica', icono: '🔧' },
    { titulo: 'Talento Humano', url: '/administrativo/talento-humano', icono: '👥' },
    { titulo: 'Jurídica', url: '/administrativo/juridica', icono: '⚖️' },
    { titulo: 'Financiera', url: '/administrativo/financiera', icono: '💰' },
    { titulo: 'Plataforma Estratégica', url: '/institucional/plataforma', icono: '🎯' },
    { titulo: 'Historia Institucional', url: '/institucional/historia', icono: '🏥' },
];

// Conjunto por defecto: se muestra a usuarios sin sesión o sin favoritos guardados.
const DEFAULT_ACCESOS = [
    { titulo: 'Noticias', url: '/noticias', icono: '📰' },
    { titulo: 'Gestión Documental', url: '/documental', icono: '📁' },
    { titulo: 'Directorio Telefónico', url: '/institucional/directorio', icono: '☎️' },
    { titulo: 'Mesa de Ayuda', url: '/mesa-de-ayuda', icono: '🛠️' },
    { titulo: 'Sistemas', url: '/sistemas', icono: '💻' },
];

const esEnlaceExterno = (url) => /^https?:\/\//i.test(url || '');

function AccesosRapidos() {
    const { user } = useAuth();
    const logueado = !!user;

    const [favoritos, setFavoritos] = useState(DEFAULT_ACCESOS);
    const [catalogo, setCatalogo] = useState(CATALOGO_INTERNO);
    const [editando, setEditando] = useState(false);
    const [borrador, setBorrador] = useState([]);
    const [guardando, setGuardando] = useState(false);
    const [cargando, setCargando] = useState(logueado);

    // Catálogo: destinos internos + accesos globales del admin + aplicativos (sistemas).
    useEffect(() => {
        let activo = true;
        (async () => {
            let base = [...CATALOGO_INTERNO];
            try {
                const cfg = await configService.getConfig('accesos_rapidos');
                if (cfg && Array.isArray(cfg.items)) {
                    const vistos = new Set(base.map((x) => x.url));
                    const extra = cfg.items.filter((it) => it && it.url && !vistos.has(it.url));
                    base = [...base, ...extra];
                }
            } catch (e) { /* sin config global: se sigue con lo interno */ }
            try {
                const sistemas = await sistemasService.getSistemas();
                if (!activo) return;
                const apps = Array.isArray(sistemas)
                    ? sistemas.filter((s) => s && s.url && s.activo !== false).map((s) => ({ titulo: s.nombre, url: s.url, icono: '🚀' }))
                    : [];
                setCatalogo([...base, ...apps]);
            } catch (e) {
                if (activo) setCatalogo(base);
            }
        })();
        return () => { activo = false; };
    }, []);

    // Favoritos del usuario autenticado.
    useEffect(() => {
        let activo = true;
        if (!logueado) {
            setFavoritos(DEFAULT_ACCESOS);
            setCargando(false);
            return () => { activo = false; };
        }
        setCargando(true);
        (async () => {
            try {
                const data = await accesosService.getMisAccesos();
                if (!activo) return;
                setFavoritos(Array.isArray(data) && data.length ? data : DEFAULT_ACCESOS);
            } catch (e) {
                if (activo) setFavoritos(DEFAULT_ACCESOS);
            } finally {
                if (activo) setCargando(false);
            }
        })();
        return () => { activo = false; };
    }, [logueado]);

    const abrirEditor = () => { setBorrador([...favoritos]); setEditando(true); };
    const cancelar = () => { setEditando(false); setBorrador([]); };

    const enBorrador = (url) => borrador.some((a) => a.url === url);

    const toggle = (item) => {
        setBorrador((prev) => {
            if (prev.some((a) => a.url === item.url)) {
                return prev.filter((a) => a.url !== item.url);
            }
            if (prev.length >= 20) return prev;
            return [...prev, { titulo: item.titulo, url: item.url, icono: item.icono }];
        });
    };

    const quitar = (url) => setBorrador((prev) => prev.filter((a) => a.url !== url));

    const mover = (idx, dir) => {
        setBorrador((prev) => {
            const arr = [...prev];
            const j = idx + dir;
            if (j < 0 || j >= arr.length) return prev;
            [arr[idx], arr[j]] = [arr[j], arr[idx]];
            return arr;
        });
    };

    const guardar = async () => {
        setGuardando(true);
        try {
            const guardados = await accesosService.updateMisAccesos(borrador);
            setFavoritos(Array.isArray(guardados) && guardados.length ? guardados : borrador);
            setEditando(false);
            setBorrador([]);
        } catch (e) {
            window.alert('No se pudieron guardar tus accesos rápidos. Intenta de nuevo.');
        } finally {
            setGuardando(false);
        }
    };

    const renderTarjeta = (item) => {
        const contenido = (
            <>
                <span className="acceso-icono">{item.icono || '🔗'}</span>
                <span className="acceso-titulo">{item.titulo}</span>
            </>
        );
        return esEnlaceExterno(item.url) ? (
            <a key={item.url} className="acceso-card" href={item.url} target="_blank" rel="noopener noreferrer">
                {contenido}
            </a>
        ) : (
            <Link key={item.url} className="acceso-card" to={item.url}>
                {contenido}
            </Link>
        );
    };

    return (
        <section className="accesos-rapidos">
            <div className="accesos-header">
                <h2>Accesos Rápidos</h2>
                {logueado && !editando && (
                    <button type="button" className="accesos-editar" onClick={abrirEditor}>
                        ✏️ Personalizar
                    </button>
                )}
            </div>
            <hr />

            {!editando ? (
                cargando ? (
                    <p className="accesos-vacio">Cargando accesos…</p>
                ) : favoritos.length === 0 ? (
                    <p className="accesos-vacio">
                        No tienes accesos rápidos configurados.
                        {logueado ? ' Usa «Personalizar» para agregar los tuyos.' : ''}
                    </p>
                ) : (
                    <div className="accesos-grid">
                        {favoritos.map(renderTarjeta)}
                    </div>
                )
            ) : (
                <div className="accesos-editor">
                    <div className="accesos-editor-col">
                        <h4>Mis accesos ({borrador.length}/20)</h4>
                        {borrador.length === 0 && <p className="accesos-vacio">Aún no has agregado ninguno.</p>}
                        <ul className="accesos-seleccion">
                            {borrador.map((a, i) => (
                                <li key={a.url}>
                                    <span className="acceso-icono">{a.icono || '🔗'}</span>
                                    <span className="acceso-titulo">{a.titulo}</span>
                                    <span className="accesos-acciones">
                                        <button type="button" onClick={() => mover(i, -1)} disabled={i === 0} title="Subir">▲</button>
                                        <button type="button" onClick={() => mover(i, 1)} disabled={i === borrador.length - 1} title="Bajar">▼</button>
                                        <button type="button" onClick={() => quitar(a.url)} title="Quitar">✕</button>
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div className="accesos-editor-col">
                        <h4>Disponibles</h4>
                        <ul className="accesos-disponibles">
                            {catalogo.map((c) => (
                                <li key={c.url} className={enBorrador(c.url) ? 'agregado' : ''}>
                                    <span className="acceso-icono">{c.icono || '🔗'}</span>
                                    <span className="acceso-titulo">{c.titulo}</span>
                                    <button type="button" onClick={() => toggle(c)}>
                                        {enBorrador(c.url) ? 'Quitar' : 'Agregar'}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div className="accesos-editor-footer">
                        <button type="button" className="acceso-btn secundario" onClick={cancelar} disabled={guardando}>
                            Cancelar
                        </button>
                        <button type="button" className="acceso-btn primario" onClick={guardar} disabled={guardando}>
                            {guardando ? 'Guardando…' : 'Guardar'}
                        </button>
                    </div>
                </div>
            )}
        </section>
    );
}

export default AccesosRapidos;
