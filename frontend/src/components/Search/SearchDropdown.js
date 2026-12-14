import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, X, Loader, FileText, Newspaper, FileDown, Phone, Monitor, ArrowRight } from 'lucide-react';
import searchService from '../../services/api/search.service';
import './SearchDropdown.css';

/* ---- Icono por tipo ---- */
const TYPE_ICON = {
    pagina:     { icon: FileText,  cls: 'icon-pagina',     label: 'Páginas' },
    noticia:    { icon: Newspaper, cls: 'icon-noticia',    label: 'Noticias' },
    documento:  { icon: FileDown,  cls: 'icon-documento',  label: 'Documentos' },
    directorio: { icon: Phone,     cls: 'icon-directorio', label: 'Directorio' },
    sistema:    { icon: Monitor,   cls: 'icon-sistema',    label: 'Sistemas' },
};

/* ---- URL de resultado ---- */
function buildUrl(result) {
    switch (result.type) {
        case 'pagina':     return (result.ref && String(result.ref).startsWith('/')) ? result.ref : `/pagina/${result.ref}`;
        case 'noticia':    return `/noticias/${result.ref}`;
        case 'documento':  return result.ref; // ruta directa o URL externa
        case 'directorio': return '/institucional/directorio';
        case 'sistema':    return result.ref || '/sistemas';
        default:           return '#';
    }
}

function esExterno(url) {
    return url.startsWith('http') || url.startsWith('/uploads');
}

export default function SearchDropdown() {
    const [query, setQuery] = useState('');
    const [grouped, setGrouped] = useState({});
    const [loading, setLoading] = useState(false);
    const [open, setOpen] = useState(false);
    const [total, setTotal] = useState(0);
    const [activeIndex, setActiveIndex] = useState(-1);

    const navigate = useNavigate();
    const wrapperRef = useRef(null);
    const inputRef   = useRef(null);
    const debounceRef = useRef(null);

    // Lista plana en el MISMO orden en que se dibujan los grupos (para ↑/↓ + Enter)
    const flat = useMemo(() => {
        const arr = [];
        Object.entries(grouped).forEach(([, items]) => items.forEach((it) => arr.push(it)));
        return arr;
    }, [grouped]);

    // Al cambiar los resultados, reinicia la selección de teclado
    useEffect(() => { setActiveIndex(-1); }, [flat]);

    // Mantiene visible el elemento activo al navegar con flechas
    useEffect(() => {
        if (activeIndex < 0) return;
        const el = document.getElementById(`search-item-${activeIndex}`);
        if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
    }, [activeIndex]);

    /* ---- Atajo global: Ctrl+K / Cmd+K abre y enfoca la búsqueda ---- */
    useEffect(() => {
        const onKey = (e) => {
            if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
                e.preventDefault();
                inputRef.current?.focus();
                inputRef.current?.select();
                if (query.trim().length >= 2) setOpen(true);
            }
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [query]);

    /* ---- Cierra al clic externo ---- */
    useEffect(() => {
        const handler = (e) => {
            if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
                setOpen(false);
            }
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    /* ---- Búsqueda con debounce ---- */
    const doSearch = useCallback(async (q) => {
        if (!q || q.length < 3) {
            setGrouped({}); setTotal(0); setOpen(false);
            return;
        }
        setLoading(true); setOpen(true);
        try {
            const data = await searchService.globalSearch(q, 4);
            setGrouped(data.grouped || {});
            setTotal(data.total || 0);
        } catch {
            setGrouped({}); setTotal(0);
        } finally {
            setLoading(false);
        }
    }, []);

    const handleChange = (e) => {
        const val = e.target.value;
        setQuery(val);
        clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => doSearch(val), 350);
    };

    /* ---- Abre un resultado concreto (interno o externo) ---- */
    const abrirResultado = useCallback((result) => {
        const url = buildUrl(result);
        setOpen(false);
        if (esExterno(url)) {
            window.open(url, url.startsWith('http') ? '_blank' : '_self', 'noopener,noreferrer');
        } else {
            navigate(url);
        }
    }, [navigate]);

    const irATodosLosResultados = useCallback(() => {
        const q = query.trim();
        if (q.length >= 2) {
            setOpen(false);
            navigate(`/buscar?q=${encodeURIComponent(q)}`);
        }
    }, [navigate, query]);

    /* ---- Teclado: flechas navegan, Enter abre, Escape cierra ---- */
    const handleKeyDown = (e) => {
        if (e.key === 'ArrowDown' && flat.length > 0) {
            e.preventDefault();
            setActiveIndex((i) => Math.min(i + 1, flat.length - 1));
            return;
        }
        if (e.key === 'ArrowUp' && flat.length > 0) {
            e.preventDefault();
            setActiveIndex((i) => Math.max(i - 1, 0));
            return;
        }
        if (e.key === 'Enter') {
            if (activeIndex >= 0 && flat[activeIndex]) {
                e.preventDefault();
                abrirResultado(flat[activeIndex]);
            } else if (query.trim().length >= 2) {
                irATodosLosResultados();
            }
            return;
        }
        if (e.key === 'Escape') {
            setOpen(false);
            setQuery('');
            inputRef.current?.blur();
        }
    };

    const clear = () => {
        setQuery(''); setGrouped({}); setTotal(0); setOpen(false);
        inputRef.current?.focus();
    };

    const mostrarPanel = open && query.trim().length >= 2;

    /* ============================================================
       Render
       ============================================================ */
    return (
        <div className="search-global-wrapper" ref={wrapperRef}>
            {/* Input */}
            <div className="search-global-input-wrap">
                <Search size={15} className="search-global-icon" />
                <input
                    ref={inputRef}
                    type="text"
                    className="search-global-input"
                    placeholder="Buscar en la intranet…"
                    value={query}
                    onChange={handleChange}
                    onKeyDown={handleKeyDown}
                    onFocus={() => { if (query.trim().length >= 2) setOpen(true); }}
                    autoComplete="off"
                />
                {query ? (
                    <button className="search-global-clear" onClick={clear} title="Limpiar">
                        <X size={14} />
                    </button>
                ) : (
                    <kbd className="search-global-kbd" title="Atajo de búsqueda">Ctrl K</kbd>
                )}
            </div>

            {/* Dropdown */}
            {mostrarPanel && (
                <div className="search-dropdown-panel">
                    {/* Header */}
                    <div className="search-dropdown-header">
                        <span>Resultados para <strong>"{query}"</strong></span>
                        {!loading && <span>{total} encontrados</span>}
                    </div>

                    {/* Loading */}
                    {loading && (
                        <div className="search-dropdown-loading">
                            <Loader size={18} style={{ animation: 'spin 1s linear infinite' }} />
                            Buscando…
                        </div>
                    )}

                    {/* Sin resultados */}
                    {!loading && total === 0 && (
                        <div className="search-dropdown-empty">
                            😕 Sin resultados para <strong>"{query}"</strong>
                        </div>
                    )}

                    {/* Resultados agrupados */}
                    {!loading && total > 0 && (
                        <>
                            {(() => {
                                let idx = -1; // contador global para alinear con la lista plana
                                return Object.entries(grouped).map(([type, items]) => {
                                    const meta = TYPE_ICON[type] || TYPE_ICON.pagina;
                                    const Icon = meta.icon;
                                    return (
                                        <div key={type}>
                                            <div className="search-group-label">
                                                <Icon size={12} /> {meta.label}
                                            </div>
                                            {items.map((item) => {
                                                idx += 1;
                                                const myIndex = idx;
                                                const url = buildUrl(item);
                                                const externo = esExterno(url);
                                                const content = (
                                                    <>
                                                        <div className={`search-result-icon ${meta.cls}`}>
                                                            <Icon size={16} />
                                                        </div>
                                                        <div className="search-result-body">
                                                            <div className="search-result-title">{item.titulo}</div>
                                                            {item.descripcion && (
                                                                <div className="search-result-desc">{item.descripcion}</div>
                                                            )}
                                                            {item.categoria && (
                                                                <span className="search-result-cat">{item.categoria}</span>
                                                            )}
                                                        </div>
                                                    </>
                                                );
                                                const cls = `search-result-item${activeIndex === myIndex ? ' active' : ''}`;

                                                return externo ? (
                                                    <a
                                                        key={myIndex}
                                                        id={`search-item-${myIndex}`}
                                                        href={url}
                                                        target={url.startsWith('http') ? '_blank' : '_self'}
                                                        rel="noopener noreferrer"
                                                        className={cls}
                                                        onMouseEnter={() => setActiveIndex(myIndex)}
                                                        onClick={() => setOpen(false)}
                                                    >
                                                        {content}
                                                    </a>
                                                ) : (
                                                    <Link
                                                        key={myIndex}
                                                        id={`search-item-${myIndex}`}
                                                        to={url}
                                                        className={cls}
                                                        onMouseEnter={() => setActiveIndex(myIndex)}
                                                        onClick={() => setOpen(false)}
                                                    >
                                                        {content}
                                                    </Link>
                                                );
                                            })}
                                        </div>
                                    );
                                });
                            })()}
                        </>
                    )}

                    {/* Footer */}
                    {!loading && total > 0 && (
                        <div className="search-dropdown-footer">
                            <button
                                onClick={irATodosLosResultados}
                                style={{
                                    background: 'none', border: 'none', cursor: 'pointer',
                                    display: 'inline-flex', alignItems: 'center', gap: 5,
                                    fontWeight: 600, color: '#1a2744', fontSize: '0.82rem'
                                }}
                            >
                                Ver todos los resultados <ArrowRight size={14} />
                            </button>
                        </div>
                    )}

                    {/* Pista de teclado */}
                    {!loading && total > 0 && (
                        <div className="search-dropdown-hint">
                            <span><kbd>↑</kbd><kbd>↓</kbd> navegar</span>
                            <span><kbd>Enter</kbd> abrir</span>
                            <span><kbd>Esc</kbd> cerrar</span>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
