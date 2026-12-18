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
  'mapa-procesos'
]);

function Header() {
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const { user, logout, isSuperuser, hasPermission } = useAuth();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [dynamicPages, setDynamicPages] = useState([]);
  const [menuSecciones, setMenuSecciones] = useState([]);
  const [intranetVieja, setIntranetVieja] = useState(null);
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
                <i className="fas fa-user-check"></i> Hola, {user.username}
              </button>
              {showUserMenu && (
                <div className="user-dropdown">
                  {isSuperuser && isSuperuser() && (
                    <>
                      <Link to="/admin/usuarios" className="dropdown-item" style={{ fontWeight: 'bold', color: '#0056b3' }}>
                        <i className="fas fa-users-cog"></i> Gestión de Usuarios y Roles
                      </Link>
                      <hr />
                    </>
                  )}
                  {hasPermission && hasPermission('slider') && (
                    <Link to="/admin/slider" className="dropdown-item">Gestionar Slider</Link>
                  )}
                  {hasPermission && hasPermission('noticias') && (
                    <Link to="/admin/news" className="dropdown-item">Gestionar Noticias</Link>
                  )}
                  {hasPermission && hasPermission('sistemas') && (
                    <Link to="/admin/sistemas" className="dropdown-item">Gestionar Sistemas</Link>
                  )}
                  {hasPermission && hasPermission('notificaciones') && (
                    <Link to="/admin/notificaciones" className="dropdown-item">Gestionar Notificaciones</Link>
                  )}
                  {hasPermission && hasPermission('analytics') && (
                    <Link to="/admin/analytics" className="dropdown-item">Panel de Analíticas</Link>
                  )}
                  {((isSuperuser && isSuperuser()) || (hasPermission && hasPermission('paginas'))) && (
                    <Link to="/admin/paginas" className="dropdown-item">
                      <i className="fas fa-file-alt"></i> Gestionar Páginas y Artículos
                    </Link>
                  )}
                  {isSuperuser && isSuperuser() && (
                    <Link to="/admin/secciones" className="dropdown-item">
                      <i className="fas fa-bars"></i> Secciones del Menú
                    </Link>
                  )}
                  {isSuperuser && isSuperuser() && (
                    <Link to="/admin/configuracion" className="dropdown-item">
                      <i className="fas fa-gear"></i> Configuración del sitio
                    </Link>
                  )}
                  {isSuperuser && isSuperuser() && (
                    <Link to="/admin/archivos" className="dropdown-item">
                      <i className="fas fa-folder-tree"></i> Gestor de Archivos
                    </Link>
                  )}
                  {((isSuperuser && isSuperuser()) || (hasPermission && hasPermission('directorio'))) && (
                    <Link to="/admin/directorio" className="dropdown-item">
                      <i className="fas fa-phone"></i> Gestionar Directorio
                    </Link>
                  )}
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
        <ul className="nav-menu">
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
                <li key={`sec-${sec.id}`} className="nav-item-dropdown">
                  <span className="nav-label">{sec.nombre} <i className="fas fa-chevron-down"></i></span>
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
              <li className="nav-item-dropdown">
                <span className="nav-label">Institucional <i className="fas fa-chevron-down"></i></span>
                <ul className="dropdown-menu">
                  <li><NavLink to="/institucional/plataforma">Plataforma Estratégica</NavLink></li>
                  <li><NavLink to="/institucional/historia">Historia</NavLink></li>
                  <li><NavLink to="/institucional/directorio">Directorio</NavLink></li>
                  {getDynamicLinks('institucional').map(p => (
                    <li key={p.id}><NavLink to={`/pagina/${p.slug}`}>{p.titulo}</NavLink></li>
                  ))}
                </ul>
              </li>

              <li className="nav-item-dropdown">
                <span className="nav-label">Procesos <i className="fas fa-chevron-down"></i></span>
                <ul className="dropdown-menu">
                  <li><NavLink to="/procesos/mapa">Mapa de Procesos</NavLink></li>
                  <li><NavLink to="/procesos/calidad">Gestión de Calidad</NavLink></li>
                  <li><NavLink to="/procesos/seguridad-paciente">Seguridad del Paciente</NavLink></li>
                  {getDynamicLinks('procesos').map(p => (
                    <li key={p.id}><NavLink to={`/pagina/${p.slug}`}>{p.titulo}</NavLink></li>
                  ))}
                </ul>
              </li>

              <li className="nav-item-dropdown">
                <span className="nav-label">Asistencial <i className="fas fa-chevron-down"></i></span>
                <ul className="dropdown-menu">
                  <li><NavLink to="/gpc">Guías de Práctica Clínica</NavLink></li>
                  <li><NavLink to="/asistencial/protocolos">Protocolos</NavLink></li>
                  <li><NavLink to="/asistencial/biomedica">Gestión Biomédica</NavLink></li>
                  {getDynamicLinks('asistencial').map(p => (
                    <li key={p.id}><NavLink to={`/pagina/${p.slug}`}>{p.titulo}</NavLink></li>
                  ))}
                </ul>
              </li>

              <li className="nav-item-dropdown">
                <span className="nav-label">Administrativo <i className="fas fa-chevron-down"></i></span>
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
                <li className="nav-item-dropdown">
                  <span className="nav-label">Más Secciones <i className="fas fa-chevron-down"></i></span>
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
