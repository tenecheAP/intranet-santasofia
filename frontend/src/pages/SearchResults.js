import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import {
    Search, FileText, Newspaper, FileDown, Phone, Monitor,
    Loader, ChevronRight, X
} from 'lucide-react';
import searchService from '../services/api/search.service';
import './SearchResults.css';

/* ---- Metadatos por tipo ---- */
const TYPE_META = {
    pagina:     { label: 'Página',     Icon: FileText,  badge: 'badge-pagina',     src: 'pagina' },
    noticia:    { label: 'Noticia',    Icon: Newspaper, badge: 'badge-noticia',    src: 'noticia' },
    documento:  { label: 'Documento',  Icon: FileDown,  badge: 'badge-documento',  src: 'documento' },
    directorio: { label: 'Directorio', Icon: Phone,     badge: 'badge-directorio', src: 'directorio' },
    sistema:    { label: 'Sistema',    Icon: Monitor,   badge: 'badge-sistema',    src: 'sistema' },
};

const FILTERS = [
    { id: '', label: 'Todo' },
    { id: 'pagina',     label: 'Páginas' },
    { id: 'noticia',    label: 'Noticias' },
    { id: 'documento',  label: 'Documentos' },
    { id: 'directorio', label: 'Directorio' },
    { id: 'sistema',    label: 'Sistemas' },
];

function buildUrl(result) {
    switch (result.type) {
        case 'pagina':     return (result.ref && String(result.ref).startsWith('/')) ? result.ref : `/pagina/${result.ref}`;
        case 'noticia':    return `/noticias/${result.ref}`;
        case 'documento':  return result.ref;
        case 'directorio': return '/institucional/directorio';
        case 'sistema':    return result.ref || '/sistemas';
        default:           return '#';
    }
}

export default function SearchResults() {
    const [searchParams, setSearchParams] = useSearchParams();
    const navigate = useNavigate();

    const initialQ = searchParams.get('q') || '';
    const [inputQ, setInputQ] = useState(initialQ);
    const [activeFilter, setActiveFilter] = useState('');
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searched, setSearched] = useState(false);
    const [counts, setCounts] = useState({});

    const doSearch = useCallback(async (q) => {
        if (!q || q.trim().length < 2) return;
        setLoading(true); setSearched(true);
        try {
            const data = await searchService.globalSearch(q, 20);
            const rows = data.results || [];
            setResults(rows);
            // contar por tipo
            const c = {};
            rows.forEach(r => { c[r.type] = (c[r.type] || 0) + 1; });
            setCounts(c);
        } catch {
            setResults([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (initialQ) doSearch(initialQ);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleSearch = (e) => {
        e?.preventDefault();
        const q = inputQ.trim();
        if (q.length < 2) return;
        setSearchParams({ q });
        doSearch(q);
    };

    const filtered = activeFilter
        ? results.filter(r => r.type === activeFilter)
        : results;

    return (
        <div className="search-results-page">
            {/* Header */}
            <div className="search-results-header">
                <h1>🔍 Búsqueda Global</h1>
                {searched && !loading && (
                    <p>
                        {results.length > 0
                            ? <>{results.length} resultados para <strong>"{searchParams.get('q')}"</strong></>
                            : <>Sin resultados para <strong>"{searchParams.get('q')}"</strong></>
                        }
                    </p>
                )}
            </div>

            {/* Barra de búsqueda */}
            <form onSubmit={handleSearch} className="search-results-bar">
                <input
                    type="text"
                    value={inputQ}
                    onChange={e => setInputQ(e.target.value)}
                    placeholder="Buscar en la intranet…"
                    autoFocus
                />
                <button type="submit">
                    <Search size={16} /> Buscar
                </button>
            </form>

            {/* Filter chips */}
            {results.length > 0 && (
                <div className="search-filter-chips">
                    {FILTERS.map(f => {
                        const count = f.id ? (counts[f.id] || 0) : results.length;
                        if (f.id && !count) return null;
                        return (
                            <button
                                key={f.id}
                                className={`filter-chip ${activeFilter === f.id ? 'active' : ''}`}
                                onClick={() => setActiveFilter(f.id)}
                            >
                                {f.label}
                                <span className="chip-count">{count}</span>
                            </button>
                        );
                    })}
                </div>
            )}

            {/* Loading */}
            {loading && (
                <div className="search-loading">
                    <Loader size={40} style={{ animation: 'spin 1s linear infinite' }} />
                    <p>Buscando…</p>
                </div>
            )}

            {/* Sin resultados */}
            {!loading && searched && filtered.length === 0 && (
                <div className="search-empty">
                    <Search size={48} />
                    <p style={{ marginTop: 12, color: '#546e9a' }}>
                        {activeFilter
                            ? `Sin resultados de tipo "${FILTERS.find(f => f.id === activeFilter)?.label}" para "${searchParams.get('q')}"`
                            : `No encontramos nada para "${searchParams.get('q')}". Intenta con otro término.`
                        }
                    </p>
                    {activeFilter && (
                        <button
                            onClick={() => setActiveFilter('')}
                            style={{ marginTop: 12, padding: '8px 16px', borderRadius: 20, border: '1px solid #d0d7e3', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                        >
                            <X size={14} /> Ver todos los tipos
                        </button>
                    )}
                </div>
            )}

            {/* Resultados */}
            {!loading && filtered.length > 0 && (
                <div className="search-results-list">
                    {filtered.map((item, i) => {
                        const meta = TYPE_META[item.type] || TYPE_META.pagina;
                        const { Icon } = meta;
                        const url = buildUrl(item);
                        const isExternal = url.startsWith('http') || url.startsWith('/uploads');

                        const cardContent = (
                            <>
                                <div className={`src-icon ${item.type}`}>
                                    <Icon size={20} />
                                </div>
                                <div className="src-body">
                                    <div className="src-title">{item.titulo}</div>
                                    {item.descripcion && (
                                        <div className="src-desc">{item.descripcion}</div>
                                    )}
                                    <div className="src-meta">
                                        <span className={`src-badge ${meta.badge}`}>{meta.label}</span>
                                        {item.categoria && item.categoria !== meta.label && (
                                            <span className="src-cat">{item.categoria}</span>
                                        )}
                                    </div>
                                </div>
                                <ChevronRight size={18} className="src-arrow" />
                            </>
                        );

                        return isExternal ? (
                            <a
                                key={i}
                                href={url}
                                target={url.startsWith('http') ? '_blank' : '_self'}
                                rel="noopener noreferrer"
                                className="search-result-card"
                            >
                                {cardContent}
                            </a>
                        ) : (
                            <Link key={i} to={url} className="search-result-card">
                                {cardContent}
                            </Link>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

