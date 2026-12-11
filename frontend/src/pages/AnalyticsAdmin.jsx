// AnalyticsAdmin.jsx
// Panel de administración de analíticas de visitas.
// NOTA: los nombres de campo coinciden con lo que devuelve el backend
// (analytics.controller.js): pagina/visitas/fecha/tipo_dispositivo/navegador/total
// y el filtro de fechas usa desde/hasta (no start/end).

import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  getOverview,
  getTopPages,
  getVisitsByDate,
  getDeviceStats,
  getBrowserStats,
} from '../services/api/analytics.service';
import './AnalyticsAdmin.css';

const n = (v) => Number(v || 0).toLocaleString('es-CO');

const fmtFecha = (fecha) => {
  if (!fecha) return '';
  const d = new Date(fecha);
  if (isNaN(d)) return String(fecha);
  return d.toLocaleDateString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric' });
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
  const [dateRange, setDateRange] = useState({ start: '', end: '' });

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      // El backend filtra por desde/hasta
      const params = {};
      if (dateRange.start) params.desde = dateRange.start;
      if (dateRange.end) params.hasta = dateRange.end;

      const [ov, tp, vb, ds, bs] = await Promise.all([
        getOverview(params),
        getTopPages(params),
        getVisitsByDate(params),
        getDeviceStats(params),
        getBrowserStats(params),
      ]);

      setOverview(ov.data || null);
      setTopPages(Array.isArray(tp.data) ? tp.data : []);
      setVisitsByDate(Array.isArray(vb.data) ? vb.data : []);
      setDeviceStats(Array.isArray(ds.data) ? ds.data : []);
      setBrowserStats(Array.isArray(bs.data) ? bs.data : []);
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

  const handleDateChange = (e) => {
    const { name, value } = e.target;
    setDateRange((prev) => ({ ...prev, [name]: value }));
  };

  const handleApplyFilters = () => fetchData();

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

      <div className="filters">
        <label>
          Desde:{' '}
          <input type="date" name="start" value={dateRange.start} onChange={handleDateChange} />
        </label>
        <label>
          Hasta:{' '}
          <input type="date" name="end" value={dateRange.end} onChange={handleDateChange} />
        </label>
        <button className="btn-apply" onClick={handleApplyFilters} disabled={loading}>
          {loading ? 'Cargando...' : 'Aplicar'}
        </button>
      </div>

      {error && (
        <div style={{ margin: '1rem 0', padding: '0.8rem 1rem', background: '#fdecea', color: '#b71c1c', borderRadius: 6 }}>
          {error}
        </div>
      )}

      {overview && (
        <section className="section overview">
          <h2>Resumen General</h2>
          <div className="cards">
            <div className="card">
              <div className="card-title">Visitas Totales</div>
              <div className="card-value">{n(overview.total_visitas)}</div>
            </div>
            <div className="card">
              <div className="card-title">Visitantes Únicos</div>
              <div className="card-value">{n(overview.visitantes_unicos)}</div>
            </div>
            <div className="card">
              <div className="card-title">Páginas Únicas</div>
              <div className="card-value">{n(overview.paginas_distintas)}</div>
            </div>
            <div className="card">
              <div className="card-title">Visitas Hoy</div>
              <div className="card-value">{n(overview.visitas_hoy)}</div>
            </div>
            <div className="card">
              <div className="card-title">Tiempo Promedio</div>
              <div className="card-value">{n(overview.tiempo_promedio_segundos)} s</div>
            </div>
          </div>
        </section>
      )}

      {/* Páginas más visitadas */}
      <section className="section top-pages">
        <h2>Páginas Más Visitadas</h2>
        <table className="data-table">
          <thead>
            <tr>
              <th>#</th>
              <th>URL</th>
              <th>Visitas</th>
              <th>Visitantes</th>
            </tr>
          </thead>
          <tbody>
            {topPages.length === 0 ? (
              <tr>
                <td colSpan={4} style={{ textAlign: 'center', color: '#888' }}>
                  {loading ? 'Cargando...' : 'Sin datos para el rango seleccionado'}
                </td>
              </tr>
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
              <li key={`${d.tipo_dispositivo}-${i}`}>
                {d.tipo_dispositivo || 'Desconocido'}: {n(d.total)}
              </li>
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
              <li key={`${b.navegador}-${i}`}>
                {b.navegador || 'Desconocido'}: {n(b.total)}
              </li>
            ))
          )}
        </ul>
      </section>
    </div>
  );
};

export default AnalyticsAdmin;
