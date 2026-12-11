// AnalyticsAdmin.jsx
// Panel de administración de analíticas de visitas.
// Soporta DOS modos de filtrado:
//   - "rango": rango de fechas libre (desde/hasta)
//   - "mes":   un mes concreto (YYYY-MM), internamente se traduce a desde/hasta
// Los nombres de campo coinciden con el backend (analytics.controller.js):
//   overview: total_visitas, visitantes_unicos, ips_unicas, paginas_distintas,
//             tiempo_promedio_segundos, visitas_hoy, visitantes_hoy
//   top-pages: pagina, titulo_pagina, visitas, visitantes_unicos
//   visits-by-date: fecha, visitas, visitantes
//   devices: tipo_dispositivo, total | browsers: navegador, total
//   monthly-summary: mes, visitas, visitantes_unicos, paginas_distintas

import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  getOverview,
  getTopPages,
  getVisitsByDate,
  getDeviceStats,
  getBrowserStats,
  getMonthlySummary,
} from '../services/api/analytics.service';
import './AnalyticsAdmin.css';

const n = (v) => Number(v || 0).toLocaleString('es-CO');

const fmtFecha = (fecha) => {
  if (!fecha) return '';
  const d = new Date(fecha);
  if (isNaN(d)) return String(fecha);
  return d.toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

// YYYY-MM -> { desde: 'YYYY-MM-01', hasta: 'YYYY-MM-últimoDía' }
const monthToRange = (ym) => {
  if (!ym || !/^\d{4}-\d{2}$/.test(ym)) return null;
  const [y, m] = ym.split('-').map(Number);
  const lastDay = new Date(y, m, 0).getDate(); // día 0 del mes siguiente = último del actual
  return { desde: `${ym}-01`, hasta: `${ym}-${String(lastDay).padStart(2, '0')}` };
};

// 'YYYY-MM' -> 'mes de 2026' (etiqueta legible)
const monthLabel = (ym) => {
  if (!ym || !/^\d{4}-\d{2}$/.test(ym)) return ym;
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString('es-CO', { month: 'long', year: 'numeric' });
};

const AnalyticsAdmin = () => {
  const { user, isSuperuser, hasPermission } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [overview, setOverview] = useState(null);
  const [topPages, setTopPages] = useState([]);
  const [visitsByDate, setVisitsByDate] = useState([]);
  const [deviceStats, setDeviceStats] = useState([]);
  const [browserStats, setBrowserStats] = useState([]);
  const [monthlySummary, setMonthlySummary] = useState([]);

  // Filtro: 'rango' (fechas libres) o 'mes' (mes concreto)
  const [mode, setMode] = useState('rango');
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [month, setMonth] = useState('');

  const buildParams = () => {
    if (mode === 'mes') {
      const r = monthToRange(month);
      return r ? { desde: r.desde, hasta: r.hasta } : {};
    }
    const params = {};
    if (dateRange.start) params.desde = dateRange.start;
    if (dateRange.end) params.hasta = dateRange.end;
    return params;
  };

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = buildParams();

      const [ov, tp, vb, ds, bs, ms] = await Promise.all([
        getOverview(params),
        getTopPages(params),
        getVisitsByDate(params),
        getDeviceStats(params),
        getBrowserStats(params),
        getMonthlySummary(), // resumen histórico por mes (sin filtro)
      ]);

      setOverview(ov.data || null);
      setTopPages(Array.isArray(tp.data) ? tp.data : []);
      setVisitsByDate(Array.isArray(vb.data) ? vb.data : []);
      setDeviceStats(Array.isArray(ds.data) ? ds.data : []);
      setBrowserStats(Array.isArray(bs.data) ? bs.data : []);
      setMonthlySummary(Array.isArray(ms.data) ? ms.data : []);
    } catch (err) {
      console.error('Error fetching analytics data', err);
      setError(err.message || 'No se pudieron cargar las analíticas.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleApplyFilters = () => fetchData();

  const handleClear = () => {
    setDateRange({ start: '', end: '' });
    setMonth('');
    setMode('rango');
    // forzar fetch sin filtros
    setTimeout(fetchData, 0);
  };

  const applyMonth = (ym) => {
    setMode('mes');
    setMonth(ym);
    const r = monthToRange(ym);
    const params = r ? { desde: r.desde, hasta: r.hasta } : {};
    // fetch inmediato con el mes elegido (no espera al estado)
    (async () => {
      setLoading(true); setError(null);
      try {
        const [ov, tp, vb, ds, bs] = await Promise.all([
          getOverview(params), getTopPages(params), getVisitsByDate(params),
          getDeviceStats(params), getBrowserStats(params),
        ]);
        setOverview(ov.data || null);
        setTopPages(Array.isArray(tp.data) ? tp.data : []);
        setVisitsByDate(Array.isArray(vb.data) ? vb.data : []);
        setDeviceStats(Array.isArray(ds.data) ? ds.data : []);
        setBrowserStats(Array.isArray(bs.data) ? bs.data : []);
      } catch (err) {
        setError(err.message || 'No se pudieron cargar las analíticas.');
      } finally {
        setLoading(false);
      }
    })();
  };

  if (!user || (!isSuperuser() && !hasPermission('analytics'))) {
    return (
      <div className="analytics-admin" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
        <h2>Acceso Denegado</h2>
        <p>No tienes permisos para ver el panel de analíticas.</p>
      </div>
    );
  }

  return (
    <div className="analytics-admin">
      <h1 className="page-title">Panel de Analíticas</h1>

      {/* --- Filtros --- */}
      <div className="filters" style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
        <label>
          Filtrar por:{' '}
          <select value={mode} onChange={(e) => setMode(e.target.value)}>
            <option value="rango">Rango de fechas</option>
            <option value="mes">Mes</option>
          </select>
        </label>

        {mode === 'rango' ? (
          <>
            <label>
              Desde:{' '}
              <input type="date" name="start" value={dateRange.start}
                onChange={(e) => setDateRange((p) => ({ ...p, start: e.target.value }))} />
            </label>
            <label>
              Hasta:{' '}
              <input type="date" name="end" value={dateRange.end}
                onChange={(e) => setDateRange((p) => ({ ...p, end: e.target.value }))} />
            </label>
          </>
        ) : (
          <label>
            Mes:{' '}
            <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
          </label>
        )}

        <button className="btn-apply" onClick={handleApplyFilters} disabled={loading}>
          {loading ? 'Cargando...' : 'Aplicar'}
        </button>
        <button onClick={handleClear} disabled={loading}>Limpiar</button>
      </div>

      {mode === 'mes' && month && (
        <p style={{ color: '#555', margin: '0.4rem 0' }}>
          Mostrando <strong>{monthLabel(month)}</strong>
        </p>
      )}

      {error && (
        <div style={{ margin: '1rem 0', padding: '0.8rem 1rem', background: '#fdecea', color: '#b71c1c', borderRadius: 6 }}>
          {error}
        </div>
      )}

      {overview && (
        <section className="section overview">
          <h2>Resumen General</h2>
          <div className="cards">
            <div className="card"><div className="card-title">Visitas Totales</div><div className="card-value">{n(overview.total_visitas)}</div></div>
            <div className="card"><div className="card-title">Visitantes Únicos</div><div className="card-value">{n(overview.visitantes_unicos)}</div></div>
            <div className="card"><div className="card-title">Páginas Únicas</div><div className="card-value">{n(overview.paginas_distintas)}</div></div>
            <div className="card"><div className="card-title">Visitas Hoy</div><div className="card-value">{n(overview.visitas_hoy)}</div></div>
            <div className="card"><div className="card-title">Tiempo Promedio</div><div className="card-value">{n(overview.tiempo_promedio_segundos)} s</div></div>
          </div>
        </section>
      )}

      {/* Resumen por mes (histórico) */}
      {monthlySummary.length > 0 && (
        <section className="section monthly-summary">
          <h2>Resumen por Mes</h2>
          <table className="data-table">
            <thead>
              <tr><th>Mes</th><th>Visitas</th><th>Visitantes</th><th>Páginas</th><th></th></tr>
            </thead>
            <tbody>
              {monthlySummary.map((m) => (
                <tr key={m.mes} style={month === m.mes ? { background: '#eef4ff' } : undefined}>
                  <td>{monthLabel(m.mes)}</td>
                  <td>{n(m.visitas)}</td>
                  <td>{n(m.visitantes_unicos)}</td>
                  <td>{n(m.paginas_distintas)}</td>
                  <td>
                    <button onClick={() => applyMonth(m.mes)} style={{ fontSize: '0.8rem' }}>
                      Ver mes
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {/* Páginas más visitadas */}
      <section className="section top-pages">
        <h2>Páginas Más Visitadas</h2>
        <table className="data-table">
          <thead>
            <tr><th>#</th><th>URL</th><th>Visitas</th><th>Visitantes</th></tr>
          </thead>
          <tbody>
            {topPages.length === 0 ? (
              <tr><td colSpan={4} style={{ textAlign: 'center', color: '#888' }}>
                {loading ? 'Cargando...' : 'Sin datos para el rango/mes seleccionado'}
              </td></tr>
            ) : (
              topPages.map((page, idx) => (
                <tr key={`${page.pagina}-${idx}`}>
                  <td>{idx + 1}</td>
                  <td title={page.titulo_pagina || ''}>{page.pagina}</td>
                  <td>{n(page.visitas)}</td>
                  <td>{n(page.visitantes_unicos)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>

      {/* Visitas por día */}
      <section className="section visits-by-date">
        <h2>Visitas por Día</h2>
        <ul className="visits-list">
          {visitsByDate.length === 0 ? (
            <li style={{ color: '#888' }}>{loading ? 'Cargando...' : 'Sin datos'}</li>
          ) : (
            visitsByDate.map((item, i) => (
              <li key={`${item.fecha}-${i}`}>
                <strong>{fmtFecha(item.fecha)}:</strong> {n(item.visitas)} visitas
                {item.visitantes != null ? ` · ${n(item.visitantes)} visitantes` : ''}
              </li>
            ))
          )}
        </ul>
      </section>

      {/* Dispositivos */}
      <section className="section device-stats">
        <h2>Dispositivos</h2>
        <ul className="stats-list">
          {deviceStats.length === 0 ? (
            <li style={{ color: '#888' }}>{loading ? 'Cargando...' : 'Sin datos'}</li>
          ) : (
            deviceStats.map((d, i) => (
              <li key={`${d.tipo_dispositivo}-${i}`}>{d.tipo_dispositivo || 'Desconocido'}: {n(d.total)}</li>
            ))
          )}
        </ul>
      </section>

      {/* Navegadores */}
      <section className="section browser-stats">
        <h2>Navegadores</h2>
        <ul className="stats-list">
          {browserStats.length === 0 ? (
            <li style={{ color: '#888' }}>{loading ? 'Cargando...' : 'Sin datos'}</li>
          ) : (
            browserStats.map((b, i) => (
              <li key={`${b.navegador}-${i}`}>{b.navegador || 'Desconocido'}: {n(b.total)}</li>
            ))
          )}
        </ul>
      </section>
    </div>
  );
};

export default AnalyticsAdmin;
