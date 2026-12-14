import React, { useEffect } from 'react';
import './Home.css';
import { Link } from 'react-router-dom';
import NewsCarousel from '../components/Home/NewsCarousel';
import NewsSidebar from '../components/Home/NewsSidebar';
import AccesosRapidos from '../components/Home/AccesosRapidos';
import { useNotification } from '../context/NotificationContext';
import { getActiveNotifications } from '../services/api/notifications.service';

function Home() {
  const { showNotification } = useNotification();

  useEffect(() => {
    let isMounted = true;

    const loadNotifications = async () => {
      try {
        const activeList = await getActiveNotifications();
        if (!isMounted || !Array.isArray(activeList)) return;

        const now = new Date();
        activeList.forEach((notification, index) => {
          const inicio = new Date(notification.fecha_inicio);
          const fin = new Date(notification.fecha_fin);

          // Verificar adicionalmente en cliente que esté vigente
          if (notification.activa && now >= inicio && now <= fin) {
            setTimeout(() => {
              if (isMounted) {
                showNotification(notification.mensaje, notification.tipo, notification.duracion);
              }
            }, 800 + (index * 400));
          }
        });
      } catch (error) {
        console.warn('No se pudieron cargar las notificaciones activas:', error.message);
      }
    };

    loadNotifications();

    return () => {
      isMounted = false;
    };
  }, [showNotification]);
  return (
    <div className="home-page">
      <div className="home-hero-grid">
        <div className="hero-main">
          <NewsCarousel />

          <div className="welcome-section">
            <h1>Bienvenido a la Intranet de Santa Sofía</h1>
            <p>Accede a todos los recursos, noticias y aplicativos institucionales.</p>
          </div>
        </div>
        <div className="hero-sidebar">
          <NewsSidebar />
        </div>
      </div>

      <div className="section-divider">
        <h2>Noticias Destacadas</h2>
        <hr />
        <p className="section-subtitle">Lo último que sucede en nuestra institución</p>
      </div>

      {/* We reuse the logic but in a grid format, or could be a NEW component */}
      {/* For now, let's link to the full news page prominently */}
      <div className="news-preview-banner" style={{ textAlign: 'center', marginBottom: '3rem' }}>
        <Link to="/noticias" className="btn-primary" style={{
          display: 'inline-block',
          padding: '1rem 2rem',
          backgroundColor: '#0056b3',
          color: 'white',
          borderRadius: '8px',
          textDecoration: 'none',
          fontWeight: 'bold',
          fontSize: '1.1rem'
        }}>
          📰 Ver Todas las Noticias Institucionales
        </Link>
      </div>

      <AccesosRapidos />

      <p className="welcome-message">
        Recuerda que la información aquí contenida es para uso interno.
      </p>
    </div>
  );
}

export default Home;
