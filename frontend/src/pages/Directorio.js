import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Search, Phone, Copy, Check, Loader, AlertTriangle, RefreshCw } from 'lucide-react';
import directoryService from '../services/api/directory.service';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import './Directorio.css';

function Directorio() {
    const { isSuperuser, hasPermission, user } = useAuth();
    const canEdit = user && (isSuperuser() || (hasPermission && hasPermission('directorio')));

    const [entries, setEntries] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [areas, setAreas] = useState([]);

    const [searchTerm, setSearchTerm] = useState('');
    const [filterArea, setFilterArea] = useState('');
    const [copiedExt, setCopiedExt] = useState(null);

    const load = useCallback(async () => {
        setLoading(true); setError(null);
        try {
            const [data, areasData] = await Promise.all([
                directoryService.getAllDirectory(),
                directoryService.getAreas(),
            ]);
            setEntries(data);
            setAreas(areasData);
        } catch (err) {
            setError('No se pudo cargar el directorio telefónico.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    const filteredData = useMemo(() => {
        return entries.filter(item => {
            const q = searchTerm.toLowerCase();
            const matchQ = !q ||
                item.departamento.toLowerCase().includes(q) ||
                item.extension.includes(q);
            const matchArea = !filterArea || item.area === filterArea;
            return matchQ && matchArea;
        });
    }, [entries, searchTerm, filterArea]);

    const handleCopy = (ext) => {
        navigator.clipboard.writeText(ext).catch(() => {});
        setCopiedExt(ext);
        setTimeout(() => setCopiedExt(null), 2000);
    };

    return (
        <div className="directorio-page generic-page">
            <div className="directorio-container">
                <header className="directorio-header">
                    <h1>Directorio Telefónico</h1>
                    <p>Encuentra rápidamente la extensión que necesitas</p>

                    {canEdit && (
                        <div style={{ marginBottom: 12 }}>
                            <Link
                                to="/admin/directorio"
                                style={{
                                    display: 'inline-flex', alignItems: 'center', gap: 6,
                                    background: '#1a2744', color: '#fff',
                                    padding: '7px 16px', borderRadius: 8,
                                    textDecoration: 'none', fontSize: '0.85rem', fontWeight: 600
                                }}
                            >
                                ✏️ Administrar directorio
                            </Link>
                        </div>
                    )}

                    <div className="search-container">
                        <div className="search-input-wrapper">
                            <Search className="search-icon" size={20} />
                            <input
                                type="text"
                                placeholder="Buscar por departamento o extensión..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="search-input"
                            />
                        </div>
                        {areas.length > 0 && (
                            <select
                                value={filterArea}
                                onChange={e => setFilterArea(e.target.value)}
                                style={{
                                    marginTop: 10, padding: '8px 12px',
                                    borderRadius: 8, border: '1px solid #d0d7e3',
                                    fontSize: '0.88rem', color: '#333'
                                }}
                            >
                                <option value="">Todas las áreas</option>
                                {areas.map(a => <option key={a} value={a}>{a}</option>)}
                            </select>
                        )}
                    </div>
                </header>

                {loading ? (
                    <div style={{ textAlign: 'center', padding: 48, color: '#546e9a' }}>
                        <Loader size={32} style={{ animation: 'spin 1s linear infinite' }} />
                        <p>Cargando directorio…</p>
                    </div>
                ) : error ? (
                    <div style={{ textAlign: 'center', padding: 48, color: '#c0392b' }}>
                        <AlertTriangle size={40} />
                        <p>{error}</p>
                        <button onClick={load} style={{ marginTop: 12, padding: '8px 16px', borderRadius: 8, border: '1px solid #d0d7e3', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            <RefreshCw size={14} /> Reintentar
                        </button>
                    </div>
                ) : (
                    <>
                        <div style={{ textAlign: 'right', marginBottom: 10, fontSize: '0.82rem', color: '#888' }}>
                            Mostrando {filteredData.length} de {entries.length} extensiones
                        </div>
                        <div className="directorio-grid">
                            {filteredData.length > 0 ? (
                                filteredData.map((item) => (
                                    <div key={item.id} className="dept-card">
                                        <div className="card-content" onClick={() => handleCopy(item.extension)}>
                                            <div className="dept-info">
                                                <h3 className="dept-name">{item.departamento}</h3>
                                                {item.area && (
                                                    <span style={{
                                                        fontSize: '0.72rem', background: '#e8eeff',
                                                        color: '#1a2744', borderRadius: 12,
                                                        padding: '2px 8px', fontWeight: 600
                                                    }}>{item.area}</span>
                                                )}
                                            </div>
                                            <div className="ext-container">
                                                <div className="ext-wrapper">
                                                    <span className="ext-label">Extensión</span>
                                                    <div className="flex items-center gap-2">
                                                        <span className="ext-number">{item.extension}</span>
                                                        {copiedExt === item.extension ? (
                                                            <Check size={16} className="text-green-500" />
                                                        ) : (
                                                            <Copy size={16} className="text-gray-400" />
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="copy-hint">
                                                    {copiedExt === item.extension ? '¡Copiado!' : 'Clic para copiar'}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="no-results">
                                    <Phone size={48} style={{ margin: '0 auto', opacity: 0.2 }} />
                                    <p>No se encontraron resultados para "{searchTerm}"</p>
                                </div>
                            )}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

export default Directorio;
