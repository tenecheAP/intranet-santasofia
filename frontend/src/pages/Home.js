import React, { useEffect, useState } from 'react';
import './Home.css';
import { Link } from 'react-router-dom';
import NewsCarousel from '../components/Home/NewsCarousel';
import NewsSidebar from '../components/Home/NewsSidebar';
import AccesosRapidos from '../components/Home/AccesosRapidos';
import BlockRenderer from '../components/blocks/BlockRenderer';
import { useNotification } from '../context/NotificationContext';
import { useAuth } from '../context/AuthContext';
import { getActiveNotifications } from '../services/api/notifications.service';
import pagesService from '../services/api/pages.service';

function Home() {
  const { showNotification } = useNotification();
  const { user, isSuperuser, hasPermission } = useAuth();

  const [homePage, setHomePage] = useState(null);

  const canEdit = !!user && (isSuperuser() || (hasPermission && hasPermission('paginas')));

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

  // Contenido editable del Inicio (página especial con slug 'inicio').
  useEffect(() => {
    let isMounted = true;
    pagesService.getPageBySlug('inicio')
      .then((data) => { if (isMounted && data) setHomePage(data); })
      .catch(() => { /* sin contenido editable: se ignora */ });
    return () => { isMounted = false; };
  }, []);

  const bloquesInicio = homePage && Array.isArray(homePage.bloques) ? homePage.bloques : [];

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

      {/* Contenido editable del Inicio (bloques que administra el personal autorizado) */}
      <div className="home-editable-region">
        {bloquesInicio.length > 0 && (
          <div className="home-editable-content">
            <BlockRenderer bloques={bloquesInicio} />
          </div>
        )}
        {canEdit && (
          <div className="home-edit-bar">
            {homePage && homePage.id ? (
              <Link to={`/admin/paginas?edit=${homePage.id}`} className="home-edit-btn">
                ✏️ Editar contenido del Inicio
              </Link>
            ) : (
              <Link to="/admin/paginas" className="home-edit-btn">
                ➕ Crear contenido del Inicio
              </Link>
            )}
          </div>
        )}
      </div>

      <div className="section-divider">
        <h2>Noticias Destacadas</h2>
        <hr />
        <p className="section-subtitle">Lo último que sucede en nuestra institución</p>
      </div>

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
