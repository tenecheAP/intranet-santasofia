import React, { useMemo, useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import sistemasService from '../services/api/sistemas.service';

function Sistemas() {
  const { user, isSuperuser, hasPermission } = useAuth();
  const canEdit = user && (isSuperuser() || (hasPermission && hasPermission('sistemas')));

  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState('');

  const loadSistemas = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await sistemasService.getSistemas();
      const activeApps = Array.isArray(data)
        ? data.filter(a => a.activo !== false)
        : [];
      setApps(activeApps);
    } catch (err) {
      setError('No se pudieron cargar los sistemas y aplicativos.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSistemas();
  }, [loadSistemas]);

  const filtered = useMemo(() => {
    const qRaw = query.trim();
    if (!qRaw) return apps;

    const isNumeric = /^\d+$/.test(qRaw);
    if (isNumeric) {
      const qInt = parseInt(qRaw, 10);
      return apps.filter(a => a.id === qInt || String(a.id).includes(qRaw) || String(a.orden || '').includes(qRaw));
    }

    const q = qRaw.toLowerCase();
    return apps.filter(a =>
      (a.nombre && a.nombre.toLowerCase().includes(q)) ||
      (a.descripcion && a.descripcion.toLowerCase().includes(q))
    );
  }, [query, apps]);

  return (
    <div className="home-page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1>Sistemas y Aplicativos Institucionales</h1>
          <p>Busca por nombre o número para acceder rápidamente.</p>
        </div>
        {canEdit && (
          <Link
            to="/admin/sistemas"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              background: '#1a2744',
              color: '#fff',
              padding: '8px 16px',
              borderRadius: 8,
              textDecoration: 'none',
              fontSize: '0.88rem',
              fontWeight: 600
            }}
          >
            ✏️ Administrar Sistemas
          </Link>
        )}
      </div>

      <div style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <input
          type="search"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Buscar por nombre, descripción o número..."
          className="search-input"
          style={{ width: '100%', maxWidth: 480 }}
        />
        {!loading && !error && (
          <span style={{ fontSize: '0.85rem', color: '#64748b' }}>
            {filtered.length} de {apps.length} aplicativos
          </span>
        )}
      </div>

      {loading ? (
        <div className="info-card">
          <h2>Cargando sistemas...</h2>
          <p>Consultando aplicativos disponibles en el servidor.</p>
        </div>
      ) : error ? (
        <div className="info-card">
          <h2>Error de carga</h2>
          <p>{error}</p>
          <button onClick={loadSistemas} className="card-link" style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
            Reintentar
          </button>
        </div>
      ) : (
        <div className="card-grid">
          {filtered.map((app, index) => (
            <div className="info-card" key={app.id}>
              <h2>{app.orden || index + 1}. {app.nombre}</h2>
              <p>{app.descripcion}</p>
              {app.interno ? (
                <Link to={app.url} className="card-link">Abrir</Link>
              ) : (
                <a href={app.url} target="_blank" rel="noopener noreferrer" className="card-link">Abrir</a>
              )}
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="info-card">
              <h2>Sin resultados</h2>
              <p>No se encontraron sistemas para tu búsqueda.</p>
              <button onClick={() => setQuery('')} className="card-link" style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>Ver todos</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default Sistemas;
