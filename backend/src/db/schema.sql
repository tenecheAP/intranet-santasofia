-- Crear tabla de usuarios
CREATE TABLE IF NOT EXISTS usuarios (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    rol VARCHAR(30) DEFAULT 'user',
    permisos JSONB DEFAULT '{}',
    accesos_rapidos JSONB DEFAULT '[]',
    activo BOOLEAN DEFAULT TRUE,
    debe_cambiar_password BOOLEAN DEFAULT FALSE,
    ingresos INTEGER DEFAULT 0,
    password_inicial BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Crear tabla de documentos
CREATE TABLE IF NOT EXISTS documentos (
    id SERIAL PRIMARY KEY,
    titulo VARCHAR(200) NOT NULL,
    categoria VARCHAR(50) NOT NULL,
    tipo VARCHAR(10) NOT NULL,
    fecha DATE DEFAULT CURRENT_DATE,
    url VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Crear tabla de directorio
CREATE TABLE IF NOT EXISTS directorio (
    id SERIAL PRIMARY KEY,
    departamento VARCHAR(255) NOT NULL,
    extension VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Crear tabla de anuncios
CREATE TABLE IF NOT EXISTS anuncios (
    id SERIAL PRIMARY KEY,
    titulo VARCHAR(200) NOT NULL,
    imagen_url VARCHAR(500) NOT NULL,
    link VARCHAR(500),
    es_interno BOOLEAN DEFAULT FALSE,
    contenido TEXT,
    resumen VARCHAR(500),
    orden INTEGER DEFAULT 0,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Crear tabla de noticias
CREATE TABLE IF NOT EXISTS noticias (
    id SERIAL PRIMARY KEY,
    titulo VARCHAR(200) NOT NULL,
    contenido TEXT NOT NULL,
    resumen TEXT,
    bloques JSONB DEFAULT '[]',
    imagen_url VARCHAR(500),
    fecha_publicacion DATE DEFAULT CURRENT_DATE,
    autor VARCHAR(100),
    visitas INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Plantillas reutilizables para redactar noticias (editor por bloques).
-- Cada plantilla es una lista de bloques lista para insertar; el personal solo
-- elige una y edita los textos. Se pueden agregar más desde el panel.
CREATE TABLE IF NOT EXISTS plantillas_noticias (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(120) NOT NULL,
    descripcion VARCHAR(255),
    bloques JSONB DEFAULT '[]',
    creada_por VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Crear tabla de sistemas y aplicativos
CREATE TABLE IF NOT EXISTS sistemas (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(200) NOT NULL,
    descripcion TEXT,
    url VARCHAR(500) NOT NULL,
    interno BOOLEAN DEFAULT FALSE,
    orden INTEGER DEFAULT 0,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
-- Crear tabla de categorias de documentos
CREATE TABLE IF NOT EXISTS categorias_documentos (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) UNIQUE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Crear tabla de visitas (analytics)
-- La mayoría de visitas serán anónimas; usuario_id/usuario_nombre solo se llenan si el visitante está logueado
CREATE TABLE IF NOT EXISTS visitas (
    id SERIAL PRIMARY KEY,
    session_id VARCHAR(64),
    usuario_id INTEGER,
    usuario_nombre VARCHAR(100),
    pagina VARCHAR(255) NOT NULL,
    titulo_pagina VARCHAR(255),
    pagina_origen VARCHAR(255),
    accion VARCHAR(50) DEFAULT 'pageview',
    ip_address VARCHAR(45),
    user_agent TEXT,
    navegador VARCHAR(50),
    sistema_operativo VARCHAR(50),
    tipo_dispositivo VARCHAR(20) DEFAULT 'desktop',
    resolucion_pantalla VARCHAR(20),
    duracion_segundos INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_visitas_fecha ON visitas (created_at);
CREATE INDEX IF NOT EXISTS idx_visitas_pagina ON visitas (pagina);
CREATE INDEX IF NOT EXISTS idx_visitas_session ON visitas (session_id);

-- Crear tabla de notificaciones (toasts y avisos globales)
CREATE TABLE IF NOT EXISTS notificaciones (
    id SERIAL PRIMARY KEY,
    titulo VARCHAR(200),
    mensaje TEXT NOT NULL,
    tipo VARCHAR(20) DEFAULT 'info',
    activa BOOLEAN DEFAULT TRUE,
    duracion INTEGER DEFAULT 5000,
    fecha_inicio TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_fin TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_notificaciones_vigentes ON notificaciones (activa, fecha_inicio, fecha_fin);

-- Crear tabla de páginas y artículos dinámicos (CMS)
CREATE TABLE IF NOT EXISTS paginas (
    id SERIAL PRIMARY KEY,
    slug VARCHAR(120) UNIQUE NOT NULL,
    titulo VARCHAR(255) NOT NULL,
    subtitulo VARCHAR(500),
    seccion VARCHAR(50) NOT NULL,
    contenido TEXT NOT NULL,
    imagen_portada VARCHAR(500),
    adjuntos JSONB DEFAULT '[]',
    bloques JSONB DEFAULT '[]',
    publicado BOOLEAN DEFAULT TRUE,
    destacado BOOLEAN DEFAULT FALSE,
    orden INTEGER DEFAULT 0,
    visitas INTEGER DEFAULT 0,
    autor_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_paginas_slug ON paginas(slug);
CREATE INDEX IF NOT EXISTS idx_paginas_seccion ON paginas(seccion);
CREATE INDEX IF NOT EXISTS idx_paginas_publicado ON paginas(publicado);

-- Secciones del menú de navegación (editables/creables desde el panel)
CREATE TABLE IF NOT EXISTS secciones_menu (
    id SERIAL PRIMARY KEY,
    slug VARCHAR(60) UNIQUE NOT NULL,
    nombre VARCHAR(120) NOT NULL,
    orden INTEGER DEFAULT 0,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Enlaces (items) que cuelgan de cada sección del menú
CREATE TABLE IF NOT EXISTS menu_items (
    id SERIAL PRIMARY KEY,
    seccion_id INTEGER NOT NULL REFERENCES secciones_menu(id) ON DELETE CASCADE,
    titulo VARCHAR(200) NOT NULL,
    url VARCHAR(500) NOT NULL,
    orden INTEGER DEFAULT 0,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_menu_items_seccion ON menu_items(seccion_id);

-- Configuración editable por el administrador (clave/valor JSONB).
-- Ej.: 'intranet_vieja' = { activo, etiqueta, url, abrir_nueva, ayuda }
CREATE TABLE IF NOT EXISTS configuracion (
    clave VARCHAR(60) PRIMARY KEY,
    valor JSONB DEFAULT '{}',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


