import React, { useState, useEffect, useRef } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import LoginModal from '../Auth/LoginModal';
import { Mail, Headphones, Phone, Monitor, FileText, LifeBuoy, Archive } from 'lucide-react';
import SearchDropdown from '../Search/SearchDropdown';
import './Header.css';
import logo from '../../assets/icons/logo-con-letras-fondo-blanco.png';
import almeraLogo from '../../assets/icons/almera.png';
import * as dbService from '../../services/api/db.service';
import pagesService from '../../services/api/pages.service';
import seccionesService from '../../services/api/secciones.service';
import configService from '../../services/api/config.service';

const STATIC_PAGE_SLUGS = new Set([
  'inicio',
  'plataforma',
  'historia',
  'calidad',
  'seguridad-paciente',
  'gpc',
  'protocolos',
  'biomedica',
  'talento-humano',
  'juridica',
  'financiera',
  'mapa-procesos',
  'mesa-de-ayuda'
]);

// Menú del panel de administración por defecto (respaldo si la config no carga).
// Es editable por el superusuario en /admin/menu-admin (clave 'menu_admin').
const DEFAULT_MENU_ADMIN = {
  secciones: [
    {
      titulo: 'Contenido',
      items: [
        { label: 'Gestionar Slider', url: '/admin/slider', perm: 'slider' },
        { label: 'Gestionar Noticias', url: '/admin/news', perm: 'noticias' },
        { label: 'Páginas y Artículos', url: '/admin/paginas', icon: 'fas fa-file-alt', perm: 'paginas' },
        { label: 'Gestionar Directorio', url: '/admin/directorio', icon: 'fas fa-phone', perm: 'directorio' }
      ]
    },
    {
      titulo: 'Sistema',
      items: [
        { label: 'Gestionar Sistemas', url: '/admin/sistemas', perm: 'sistemas' },
        { label: 'Gestionar Notificaciones', url: '/admin/notificaciones', perm: 'notificaciones' },
        { label: 'Panel de Analíticas', url: '/admin/analytics', perm: 'analytics' }
      ]
    },
    {
      titulo: 'Administración',
      superuserOnly: true,
      items: [
        { label: 'Usuarios y Roles', url: '/admin/usuarios', icon: 'fas fa-users-cog', superuserOnly: true },
        { label: 'Secciones del Menú', url: '/admin/secciones', icon: 'fas fa-bars', superuserOnly: true },
        { label: 'Editor del menú admin', url: '/admin/menu-admin', icon: 'fas fa-list', superuserOnly: true },
        { label: 'Configuración del sitio', url: '/admin/configuracion', icon: 'fas fa-gear', superuserOnly: true },
        { label: 'Gestor de Archivos', url: '/admin/archivos', icon: 'fas fa-folder-tree', superuserOnly: true }
      ]
    }
  ]
};

function Header() {
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const { user, logout, isSuperuser, hasPermission } = useAuth();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [dynamicPages, setDynamicPages] = useState([]);
  const [menuSecciones, setMenuSecciones] = useState([]);
  const [intranetVieja, setIntranetVieja] = useState(null);
  const [adminMenu, setAdminMenu] = useState(DEFAULT_MENU_ADMIN);
  const [navOpen, setNavOpen] = useState(false);
  const [openSec, setOpenSec] = useState(null);
  const headerRef = useRef(null);

  // Mantiene --header-height sincronizada con la altura real del header fijo.
  // Así el contenido (padding-top del body) nunca queda oculto detrás del header,
  // sin importar el ancho de pantalla ni cambios de contenido (p. ej. navegación dinámica).
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const applyHeight = () => {
      document.documentElement.style.setProperty('--header-height', `${el.offsetHeight}px`);
    };
    applyHeight();
    const ro = new ResizeObserver(applyHeight);
    ro.observe(el);
    window.addEventListener('resize', applyHeight);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', applyHeight);
    };
  }, []);

  useEffect(() => {
    pagesService.getPublicPages()
      .then(data => {
        if (Array.isArray(data)) setDynamicPages(data);
      })
      .catch(() => {});
  }, []);

  // Menú dinámico (secciones editables/creables). Si falla, se usa el menú fijo de respaldo.
  useEffect(() => {
    seccionesService.getMenu()
      .then(data => {
        if (Array.isArray(data)) setMenuSecciones(data);
      })
      .catch(() => {});
  }, []);

  // Enlace configurable a la intranet antigua (editable por el administrador).
  // Si está desactivado o sin URL, no se muestra el icono.
  useEffect(() => {
    configService.getConfig('intranet_vieja')
      .then(data => { if (data && typeof data === 'object') setIntranetVieja(data); })
      .catch(() => {});
  }, []);

  // Menú del panel de administración (editable). Si falla, se usa el de respaldo.
  useEffect(() => {
    configService.getConfig('menu_admin')
      .then(data => {
        if (data && Array.isArray(data.secciones) && data.secciones.length) setAdminMenu(data);
      })
      .catch(() => {});
  }, []);

  // ¿El usuario actual puede ver un item/sección del menú admin?
  const puedeVerItem = (it) => {
    if (it.superuserOnly) return !!(isSuperuser && isSuperuser());
    if (it.perm) return (isSuperuser && isSuperuser()) || (hasPermission && hasPermission(it.perm));
    return true;
  };

  // Responsive: hamburguesa (móvil) y desplegables por clic (en táctil no hay hover).
  const toggleSec = (key) => setOpenSec(o => (o === key ? null : key));
  const closeNav = () => { setNavOpen(false); setOpenSec(null); };

  const getDynamicLinks = (seccion) =>
    dynamicPages.filter(p => p.seccion === seccion && !STATIC_PAGE_SLUGS.has((p.slug || '').toLowerCase()));

  const handleExportDB = async () => {
    try {
      await dbService.downloadBackup();
    } catch (error) {
      alert('Error al exportar la base de datos');
    }
  };

  const handleImportDB = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Primera confirmación visual
    if (!window.confirm('¿Confirmas que deseas cargar el backup? Reemplazará los datos actuales en la base.')) {
      e.target.value = '';
      return;
    }
    // Segunda confirmación de texto para evitar errores críticos
    const typed = prompt('Escribe "RESTORE" (en mayúsculas) para confirmar la restauración de la base de datos:');
    if (typed !== 'RESTORE') {
      alert('Confirmación incorrecta. Operación cancelada.');
      e.target.value = '';
      return;
    }

    try {
      await dbService.restoreBackup(file);
      alert('Base de datos restaurada correctamente. La página se recargará.');
      window.location.reload();
    } catch (error) {
      console.error(error);
      alert('Error al restaurar la base de datos: ' + error.message);
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="header-wrapper" ref={headerRef}>
      <header className="header-top">
        <div className="header-brand">
          <Link to="/" className="header-logo-link" title="Inicio" aria-label="Ir al inicio">
            <img src={logo} alt="Logo Santa Sofia" />
          </Link>
          <div className="brand-text">
            <span>E.S.E Hospital Departamental</span>
            <h1>Universitario Santa Sofía de Caldas</h1>
            <div className="brand-support-info">
              <Headphones size={12} /> Soporte Sistemas (Fuera de oficina): <strong>3206208568</strong>
            </div>
          </div>
        </div>
        <div className="header-actions">
          <Link
            to="/documental"
            className="action-icon-btn contingency-action"
            title="Gestión Documental"
          >
            <FileText size={20} />
          </Link>

          <Link
            to="/institucional/directorio"
            className="action-icon-btn directory-action"
            title="Directorio Telefónico"
          >
            <Phone size={20} />
          </Link>

          <Link
            to="/sistemas"
            className="action-icon-btn apps-action"
            title="Sistemas y Aplicativos"
          >
            <Monitor size={20} />
          </Link>

          {intranetVieja && intranetVieja.activo && intranetVieja.url && (
            <a
              href={intranetVieja.url}
              target={intranetVieja.abrir_nueva === false ? undefined : '_blank'}
              rel="noopener noreferrer"
              className="action-icon-btn intranet-action"
              title={intranetVieja.etiqueta || 'Intranet antigua'}
            >
              <Archive size={20} />
            </a>
          )}

          <a
            href="https://mail.google.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="action-icon-btn email-action"
            title="Correo Institucional"
          >
            <Mail size={20} />
          </a>

          <Link
            to="/mesa-de-ayuda"
            className="action-icon-btn help-action"
            title="Mesa de Ayuda"
          >
            <Headphones size={20} />
          </Link>

          <a
            href="https://sgi.almeraim.com/sgi/index.php?conid=sgihss&amp;" /* URL supuesta, favor verificar */
            target="_blank"
            rel="noopener noreferrer"
            className="action-icon-btn almera-action"
            title="Almera"
          >
            <img src={almeraLogo} alt="Almera" />
          </a>

          <a
            href="https://forms.gle/841p3Dwbh2xUZgxG8"
            target="_blank"
            rel="noopener noreferrer"
            className="action-icon-btn support-action"
            title="Soporte Sistemas / Reportar Error"
          >
            <LifeBuoy size={20} />
          </a>

          {user ? (
            <div className="user-menu-container" onMouseLeave={() => setShowUserMenu(false)}>
              <button className="user-action logged-in" onClick={() => setShowUserMenu(!showUserMenu)}>
                <i className="fas fa-user-check"></i> <span className="user-name">Hola, {user.username}</span>
              </button>
              {showUserMenu && (
                <div className="user-dropdown">
                  {adminMenu.secciones.map((sec, si) => {
                    const items = (sec.items || []).filter(puedeVerItem);
                    const secOk = items.length > 0 && (!sec.superuserOnly || (isSuperuser && isSuperuser()));
                    if (!secOk) return null;
                    return (
                      <React.Fragment key={si}>
                        {si > 0 && <hr />}
                        <div className="dropdown-section-title">{sec.titulo}</div>
                        {items.map((it, ii) => (
                          <Link key={`${si}-${ii}`} to={it.url} className="dropdown-item">
                            {it.icon ? <i className={it.icon}></i> : null} {it.label}
                          </Link>
                        ))}
                      </React.Fragment>
                    );
                  })}
                  {isSuperuser && isSuperuser() && (
                    <>
                      <hr />
                      <button onClick={handleExportDB} className="dropdown-item">Exportar Base de Datos</button>
                      <label className="dropdown-item" style={{ cursor: 'pointer' }}>
                        Cargar Backup (Restaurar)
                        <input type="file" accept=".sql" onChange={handleImportDB} style={{ display: 'none' }} />
                      </label>
                    </>
                  )}
                  <hr />
                  <button onClick={logout}>Cerrar Sesión</button>
                </div>
              )}
            </div>
          ) : (
            <button className="user-action" onClick={() => setIsLoginOpen(true)}>
              <i className="fas fa-user"></i> Iniciar Sesión de Admin
            </button>
          )}
        </div>
      </header>

      {user && user.aviso_password && !user.debe_cambiar_password && (
        <div style={{
          background: '#fef3c7', color: '#92400e', borderBottom: '1px solid #fcd34d',
          padding: '7px 16px', fontSize: '13.5px', display: 'flex', alignItems: 'center', gap: '8px'
        }}>
          <i className="fas fa-triangle-exclamation"></i>
          <span>{user.aviso_password}</span>
        </div>
      )}

      <LoginModal isOpen={isLoginOpen} onClose={() => setIsLoginOpen(false)} />

      <nav className="main-navbar">
        <button
          type="button"
          className="nav-toggle"
          aria-label={navOpen ? 'Cerrar menú' : 'Abrir menú'}
          aria-expanded={navOpen}
          onClick={() => setNavOpen(o => !o)}
        >
          <i className={`fas ${navOpen ? 'fa-times' : 'fa-bars'}`}></i>
        </button>
        <ul className={`nav-menu ${navOpen ? 'open' : ''}`} onClick={(e) => { if (e.target.closest('a')) closeNav(); }}>
          <li>
            <NavLink to="/" className={({ isActive }) => isActive ? 'active' : ''}>
              Inicio
            </NavLink>
          </li>

          {menuSecciones.length > 0 ? (
            menuSecciones.map((sec) => {
              const itemsManuales = Array.isArray(sec.items) ? sec.items : [];
              const paginasSec = getDynamicLinks(sec.slug);
              if (itemsManuales.length === 0 && paginasSec.length === 0) return null;
              return (
                <li key={`sec-${sec.id}`} className={`nav-item-dropdown ${openSec === `sec-${sec.id}` ? 'open' : ''}`}>
                  <span className="nav-label" onClick={() => toggleSec(`sec-${sec.id}`)}>{sec.nombre} <i className="fas fa-chevron-down"></i></span>
                  <ul className="dropdown-menu">
                    {itemsManuales.map((item) => (
                      <li key={`it-${item.id}`}>
                        {/^https?:\/\//i.test(item.url)
                          ? <a href={item.url} target="_blank" rel="noopener noreferrer">{item.titulo}</a>
                          : <NavLink to={item.url}>{item.titulo}</NavLink>}
                      </li>
                    ))}
                    {paginasSec.map(p => (
                      <li key={`pg-${p.id}`}><NavLink to={`/pagina/${p.slug}`}>{p.titulo}</NavLink></li>
                    ))}
                  </ul>
                </li>
              );
            })
          ) : (
            <>
              <li className={`nav-item-dropdown ${openSec === 'inst' ? 'open' : ''}`}>
                <span className="nav-label" onClick={() => toggleSec('inst')}>Institucional <i className="fas fa-chevron-down"></i></span>
                <ul className="dropdown-menu">
                  <li><NavLink to="/institucional/plataforma">Plataforma Estratégica</NavLink></li>
                  <li><NavLink to="/institucional/historia">Historia</NavLink></li>
                  <li><NavLink to="/institucional/directorio">Directorio</NavLink></li>
                  {getDynamicLinks('institucional').map(p => (
                    <li key={p.id}><NavLink to={`/pagina/${p.slug}`}>{p.titulo}</NavLink></li>
                  ))}
                </ul>
              </li>

              <li className={`nav-item-dropdown ${openSec === 'proc' ? 'open' : ''}`}>
                <span className="nav-label" onClick={() => toggleSec('proc')}>Procesos <i className="fas fa-chevron-down"></i></span>
                <ul className="dropdown-menu">
                  <li><NavLink to="/procesos/mapa">Mapa de Procesos</NavLink></li>
                  <li><NavLink to="/procesos/calidad">Gestión de Calidad</NavLink></li>
                  <li><NavLink to="/procesos/seguridad-paciente">Seguridad del Paciente</NavLink></li>
                  {getDynamicLinks('procesos').map(p => (
                    <li key={p.id}><NavLink to={`/pagina/${p.slug}`}>{p.titulo}</NavLink></li>
                  ))}
                </ul>
              </li>

              <li className={`nav-item-dropdown ${openSec === 'asis' ? 'open' : ''}`}>
                <span className="nav-label" onClick={() => toggleSec('asis')}>Asistencial <i className="fas fa-chevron-down"></i></span>
                <ul className="dropdown-menu">
                  <li><NavLink to="/gpc">Guías de Práctica Clínica</NavLink></li>
                  <li><NavLink to="/asistencial/protocolos">Protocolos</NavLink></li>
                  <li><NavLink to="/asistencial/biomedica">Gestión Biomédica</NavLink></li>
                  {getDynamicLinks('asistencial').map(p => (
                    <li key={p.id}><NavLink to={`/pagina/${p.slug}`}>{p.titulo}</NavLink></li>
                  ))}
                </ul>
              </li>

              <li className={`nav-item-dropdown ${openSec === 'adm' ? 'open' : ''}`}>
                <span className="nav-label" onClick={() => toggleSec('adm')}>Administrativo <i className="fas fa-chevron-down"></i></span>
                <ul className="dropdown-menu">
                  <li><NavLink to="/administrativo/talento-humano">Talento Humano</NavLink></li>
                  <li><NavLink to="/administrativo/juridica">Jurídica y Contratación</NavLink></li>
                  <li><NavLink to="/administrativo/financiera">Gestión Financiera</NavLink></li>
                  {getDynamicLinks('administrativo').map(p => (
                    <li key={p.id}><NavLink to={`/pagina/${p.slug}`}>{p.titulo}</NavLink></li>
                  ))}
                </ul>
              </li>

              {getDynamicLinks('general').length > 0 && (
                <li className={`nav-item-dropdown ${openSec === 'mas' ? 'open' : ''}`}>
                  <span className="nav-label" onClick={() => toggleSec('mas')}>Más Secciones <i className="fas fa-chevron-down"></i></span>
                  <ul className="dropdown-menu">
                    {getDynamicLinks('general').map(p => (
                      <li key={p.id}><NavLink to={`/pagina/${p.slug}`}>{p.titulo}</NavLink></li>
                    ))}
                  </ul>
                </li>
              )}
            </>
          )}

          <li>
            <NavLink to="/indicadores" className={({ isActive }) => isActive ? 'active' : ''}>
              Indicadores
            </NavLink>
          </li>

          <li>
            <NavLink to="/documental" className={({ isActive }) => isActive ? 'active' : ''}>
              Documental
            </NavLink>
          </li>

          <li>
            <NavLink to="/sistemas" className={({ isActive }) => isActive ? 'active' : ''}>
              Sistemas
            </NavLink>
          </li>

          <li style={{ display: 'flex', alignItems: 'center', marginLeft: 'auto' }}>
            <SearchDropdown />
          </li>
        </ul>
      </nav>
    </div>
  );
}

export default Header;
