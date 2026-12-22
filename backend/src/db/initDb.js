const fs = require('fs');
const path = require('path');
const pool = require('./pool');
const { hashPassword, verifyPassword } = require('../utils/security');

const APPS_INITIAL = [
    { id: 1, name: 'Sistema de Información Softhia RTI', url: 'http://192.168.40.58:8181/RTI/', description: 'Recepción y administración de medicamentos en Farmacia, basado en norma NTC-ISO 2859-1, con registro de actas y defectos en lotes.' },
    { id: 2, name: 'Sistema de Información Ssofthia Labind', url: 'http://192.168.40.58:8181/Labind/', description: 'Registro de pacientes e insumos en la toma de muestras de laboratorio clínico; mide tiempos de espera.' },
    { id: 3, name: 'Sistema de Información Ssofthia Contacto', url: 'http://192.168.40.58:8181/CONTACTO/', description: 'Lista de espera para citas de consulta externa o procedimientos ambulatorios no asignables en Hosvital.' },
    { id: 4, name: 'Sistema de Información Ssofthia Negación de Citas', url: 'http://192.168.40.58:8181/NegacionCitas/', description: 'Registro de causas y especialidades de negaciones de citas por el centro de contacto.' },
    { id: 5, name: 'Sistema de Información Ssofthia Registro Único de Transfusiones Sanguíneas', url: 'http://192.168.40.58:8181/SABANA2014/', description: 'Gestión de solicitud, reserva, envío, devolución y facturación de hemocomponentes (Hemovigilancia).' },
    { id: 6, name: 'Sistema de Información Ssofthia Cambio de Turnos Médicos', url: 'http://192.168.40.101/CAMBIOTURNO/', description: 'Registro de diagnósticos, evolución y procedimientos pendientes para entrega de turno médico.' },
    { id: 7, name: 'Sistema de Información Ssofthia Sala de Espera: SSOFTHIA QUIRÓFANO', url: 'http://192.168.40.58:8181/ESPERACX/', description: 'Visualización en sala de espera de cirugías con avisos auditivos y visuales del estado de los procedimientos.' },
    { id: 8, name: 'Sistema de Información de Entrega de Imágenes Diagnósticas', url: 'http://192.168.40.101/ENTREGAIMAGENES/', description: 'Registro de entrega de imágenes diagnósticas a los usuarios.' },
    { id: 9, name: 'Ssofthia Stock de insumos', url: 'http://192.168.40.101/stock/public/', description: 'Control de insumos por servicio mediante lectura de códigos de barras y gestión de fechas de vencimiento.' },
    { id: 10, name: 'Abreviaturas y Acrónimos en la Historia Clínica', url: 'http://192.168.40.101/ACRONIMO/', description: 'Manual de uso de abreviaturas y acrónimos en la historia clínica.' },
    { id: 11, name: 'Sistema de Impresión Cuidados de Enfermería', url: 'http://192.168.40.58:8181/CUIDADOSENF/Vista/logueo.jsp?admin=SI', description: 'Visualización e impresión de planes de cuidados de enfermería por pabellón y cama (programados en Hosvital).' },
    { id: 12, name: 'Ssofthia Priorización Cirugías', url: 'http://192.168.40.101/HV/', description: 'Registro de documentación para priorizar procedimientos quirúrgicos.' },
    { id: 13, name: 'Ssofthia Programador Nutriciones Parenterales', url: 'http://192.168.40.58:8081/NPT/index.php', description: 'Generación de nutriciones parenterales en Farmacia según requerimientos del nutricionista.' },
    { id: 14, name: 'Ssofthia sala espera Consulta Externa', url: 'http://192.168.40.101/SALAESPERACE/', description: 'Llamado visible en pantalla para pacientes en sala de espera de consulta externa.' },
    { id: 15, name: 'Ssofthia asistencia a capacitaciones', url: 'http://192.168.40.101/ASISTENCIA/', description: 'Registro de asistencia a capacitaciones mediante código de barras del carnet.' },
    { id: 16, name: 'Ssofthia hojas de vida contratistas', url: 'http://192.168.40.101/HV/', description: 'Registro de datos y documentos de contratistas (certificaciones, vacunas, etc.) con subida de archivos.' },
    { id: 17, name: 'Ssofthia Comprobantes de Egreso', url: 'http://192.168.40.101/COPEGRESO/', description: 'Envío automático de comprobantes de egreso a correos de proveedores.' },
    { id: 18, name: 'Ssofthia cobro deudores', url: 'http://192.168.40.101/DEUDORES/', description: 'Cobro automatizado a deudores mediante correos electrónicos.' },
    { id: 19, name: 'Ssofthia LABWEB', url: 'http://192.168.40.101/LABWEB/', description: 'Consulta, impresión y descarga de resultados de laboratorio; envío de credenciales a pacientes.' },
    { id: 20, name: 'Llamados de Enfermería', url: 'http://internal.medvision.com.co:9090/CallNurseService/Index.html', description: 'Sistema de llamado con notificación en cartelera digital y gestión de indicadores.' },
    { id: 21, name: 'Carteleras Digitales', url: 'http://192.168.40.17:9090/Medvision/NurseF/', description: 'Plataforma para mostrar turnos, videos, imágenes y publicaciones en carteleras según el área.' },
    { id: 22, name: 'Softhia Plan Beneficios Contratos', url: 'http://192.168.40.101/contratoPlanBeneficios/view/modules/login.php', description: 'Asocia contratos con planes de beneficios en el sistema Hosvital.' },
    { id: 23, name: 'Productividad Fonoaudiología y Psicología V.2', url: 'http://192.168.40.101/productividad/', description: 'Sistema de registro de productividad para Fonoaudiología y Psicología.' },
    { id: 24, name: 'Productividad Fisioterapia V.2', url: 'http://192.168.40.101/htdocs/prodfis/', description: 'Sistema de registro de productividad para Fisioterapia.' },
    { id: 98, name: 'Gestión del Conocimiento-moodle', url: 'http://181.48.52.2/moodle/', description: 'Plataforma institucional para cursos virtuales, capacitaciones y gestión del aprendizaje del personal.', internalLink: true },
    { id: 99, name: 'Mesa de Ayuda', url: '/mesa-de-ayuda', description: 'Plataforma de soporte y gestión de requerimientos tecnológicos y administrativos.', internalLink: true },
];

const INITIAL_PAGES = [
    {
        slug: 'calidad',
        titulo: 'Gestión de Calidad',
        subtitulo: 'Recursos para el aseguramiento de la calidad y la mejora continua institucional.',
        seccion: 'procesos',
        contenido: '<h2>Sistema de Gestión de Calidad</h2><p>El Hospital Departamental Universitario Santa Sofía de Caldas está comprometido con la excelencia en la prestación de servicios de salud, garantizando altos estándares de calidad, seguridad y humanización.</p><h3>Objetivos de Calidad</h3><ul><li>Fortalecer la cultura de seguridad del paciente en todos los procesos asistenciales.</li><li>Optimizar la oportunidad y pertinencia en la atención médica y quirúrgica.</li><li>Promover la mejora continua a través de auditorías periódicas y planes de acción eficaces.</li></ul>',
        publicado: true,
        destacado: true,
        orden: 1
    },
    {
        slug: 'historia',
        titulo: 'Historia Institucional',
        subtitulo: 'Un recorrido por los hitos y trayectoria de nuestro hospital al servicio de Caldas.',
        seccion: 'institucional',
        contenido: '<h2>Nuestra Trayectoria</h2><p>El Hospital Departamental Universitario Santa Sofía de Caldas se ha consolidado a lo largo de las décadas como una institución de referencia en salud de alta complejidad para el Eje Cafetero y el país.</p><h3>Hitos Históricos</h3><p>Desde sus inicios, la institución ha evolucionado constantemente incorporando tecnología médica de vanguardia, infraestructura moderna y un equipo humano altamente calificado con vocación de servicio.</p>',
        publicado: true,
        destacado: false,
        orden: 2
    },
    {
        slug: 'plataforma',
        titulo: 'Plataforma Estratégica',
        subtitulo: 'Misión, visión, valores y principios que orientan nuestro quehacer institucional.',
        seccion: 'institucional',
        contenido: '<h2>Misión</h2><p>Somos una Empresa Social del Estado de mediana y alta complejidad que presta servicios de salud con calidad, seguridad y enfoque humano, formando talento humano y generando conocimiento para el bienestar de la comunidad.</p><h2>Visión</h2><p>Para el año 2028, seremos reconocidos a nivel nacional como un hospital universitario líder en calidad, innovación médica, acreditación en salud y sostenibilidad.</p><h3>Valores Institucionales</h3><ul><li><strong>Respeto:</strong> Valoramos a nuestros pacientes y compañeros de trabajo.</li><li><strong>Honestidad:</strong> Actuamos con transparencia y rectitud.</li><li><strong>Compromiso:</strong> Damos lo mejor de nosotros por la salud de nuestra comunidad.</li><li><strong>Humanización:</strong> Atendemos con calidez y empatía.</li></ul>',
        publicado: true,
        destacado: true,
        orden: 3
    },
    {
        slug: 'seguridad-paciente',
        titulo: 'Seguridad del Paciente',
        subtitulo: 'Estrategias y buenas prácticas para una atención segura y libre de eventos adversos.',
        seccion: 'procesos',
        contenido: '<h2>Programa Institucional de Seguridad del Paciente</h2><p>La seguridad de nuestros usuarios es el pilar central de todos nuestros procesos asistenciales. Trabajamos permanentemente en la prevención, detección y gestión de riesgos clínicos.</p><h3>Líneas de Acción</h3><ul><li>Correcta identificación del paciente en todos los procedimientos.</li><li>Prevención de infecciones asociadas a la atención en salud (IAAS).</li><li>Administración segura y controlada de medicamentos.</li><li>Prevención de caídas y úlceras por presión.</li></ul>',
        publicado: true,
        destacado: true,
        orden: 4
    },
    {
        slug: 'talento-humano',
        titulo: 'Talento Humano',
        subtitulo: 'Gestión y bienestar integral del equipo humano que da vida al Hospital.',
        seccion: 'administrativo',
        contenido: '<h2>Dirección de Talento Humano</h2><p>Promovemos un entorno laboral saludable, seguro y estimulante, velando por el bienestar, la capacitación continua y el desarrollo profesional de nuestros colaboradores.</p><h3>Servicios para Colaboradores</h3><ul><li>Capacitación institucional continua y convenios docentes.</li><li>Programas de bienestar social, salud ocupacional y clima laboral.</li><li>Gestión de novedades, nómina y certificaciones laborales.</li></ul>',
        publicado: true,
        destacado: false,
        orden: 5
    },
    {
        slug: 'juridica',
        titulo: 'Jurídica y Contratación',
        subtitulo: 'Marco normativo, contratos y directrices legales del Hospital.',
        seccion: 'administrativo',
        contenido: '<h2>Oficina Asesora Jurídica</h2><p>Garantizamos la seguridad jurídica de la institución mediante la asesoría legal, la observancia del marco legal colombiano y la transparencia en los procesos de contratación pública y privada.</p><h3>Áreas de Atención</h3><ul><li>Estatuto de Contratación institucional y pliegos de condiciones.</li><li>Conceptos jurídicos y acompañamiento a comités institucionales.</li><li>Respuesta a derechos de petición y requerimientos de entes de control.</li></ul>',
        publicado: true,
        destacado: false,
        orden: 6
    },
    {
        slug: 'financiera',
        titulo: 'Gestión Financiera',
        subtitulo: 'Transparencia, sostenibilidad y administración eficiente de los recursos.',
        seccion: 'administrativo',
        contenido: '<h2>Subdirección Administrativa y Financiera</h2><p>Administramos de forma eficiente y transparente los recursos institucionales, asegurando la viabilidad económica y la sostenibilidad de los servicios de salud.</p><h3>Gestión Presupuestal y Contable</h3><ul><li>Informes financieros periódicos y estados de resultados.</li><li>Facturación de servicios de salud y radicación de cuentas médicas.</li><li>Tesorería, pagos y gestión de cartera.</li></ul>',
        publicado: true,
        destacado: false,
        orden: 7
    },
    {
        slug: 'protocolos',
        titulo: 'Protocolos Asistenciales',
        subtitulo: 'Guías de procedimientos clínicos y enfermería institucionalizados.',
        seccion: 'asistencial',
        contenido: '<h2>Protocolos de Atención en Salud</h2><p>Compendio oficial de protocolos estandarizados para la práctica asistencial en hospitalización, urgencias, cirugía y cuidados intensivos.</p><h3>Consulta Rápida</h3><p>Consulta los documentos oficiales aprobados por el Comité Técnico Asistencial para garantizar la uniformidad en la toma de decisiones clínicas.</p>',
        publicado: true,
        destacado: false,
        orden: 8
    },
    {
        slug: 'biomedica',
        titulo: 'Gestión Biomédica',
        subtitulo: 'Mantenimiento, calibración y seguridad de la tecnología médica hospitalaria.',
        seccion: 'asistencial',
        contenido: '<h2>Departamento de Ingeniería Biomédica</h2><p>Garantizamos la disponibilidad, confiabilidad y seguridad de la tecnología médica mediante planes preventivos, calibraciones periódicas y soporte técnico especializado.</p><h3>Líneas de Trabajo</h3><ul><li>Mantenimiento preventivo y correctivo de equipos biomédicos.</li><li>Gestión de la tecnovigilancia y reportes de incidentes.</li><li>Capacitación en uso y operación segura de tecnologías de alta complejidad.</li></ul>',
        publicado: true,
        destacado: false,
        orden: 9
    },
    {
        slug: 'gpc',
        titulo: 'Guías de Práctica Clínica (GPC)',
        subtitulo: 'Recomendaciones clínicas basadas en la mejor evidencia científica disponible.',
        seccion: 'asistencial',
        contenido: '<h2>Guías de Práctica Clínica Institucionales</h2><p>Conjunto de directrices desarrolladas sistemáticamente para ayudar a profesionales de la salud y pacientes a tomar decisiones adecuadas frente a patologías y condiciones prioritarias.</p><h3>Metodología</h3><p>Nuestras GPC son adoptadas o adaptadas conforme a la normatividad del Ministerio de Salud y validadas por los comités científicos del Hospital.</p>',
        publicado: true,
        destacado: false,
        orden: 10
    }
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function initDb(maxRetries = 10, delayMs = 3000) {
    let attempts = 0;

    while (attempts < maxRetries) {
        attempts++;
        try {
            console.log(`[DB Auto-Init] Intentando conectar a la base de datos (Intento ${attempts}/${maxRetries})...`);
            const client = await pool.connect();

            try {
                // 1. Ejecutar schema.sql (crea todas las tablas si no existen)
                const schemaPath = path.join(__dirname, 'schema.sql');
                if (fs.existsSync(schemaPath)) {
                    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
                    await client.query(schemaSql);
                    console.log('[DB Auto-Init] Estructura de tablas e índices verificada (schema.sql).');
                }

                // 2. Asegurar columnas de roles y permisos en tabla usuarios
                await client.query(`
                    ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS rol VARCHAR(30) DEFAULT 'user';
                    ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS permisos JSONB DEFAULT '{}';
                    ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS accesos_rapidos JSONB DEFAULT '[]';
                    ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS activo BOOLEAN DEFAULT TRUE;
                    ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS debe_cambiar_password BOOLEAN DEFAULT FALSE;
                    ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS ingresos INTEGER DEFAULT 0;
                    ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS password_inicial BOOLEAN DEFAULT FALSE;
                    ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
                `);

                // Columna de visitas para noticias (aplica también a BD ya existentes)
                await client.query("ALTER TABLE noticias ADD COLUMN IF NOT EXISTS visitas INTEGER DEFAULT 0");
                // Resumen y bloques del editor por plantillas para noticias (BD ya existentes)
                await client.query("ALTER TABLE noticias ADD COLUMN IF NOT EXISTS resumen TEXT");
                await client.query("ALTER TABLE noticias ADD COLUMN IF NOT EXISTS bloques JSONB DEFAULT '[]'");

                // Plantillas reutilizables para redactar noticias (editor por bloques)
                await client.query(`
                    CREATE TABLE IF NOT EXISTS plantillas_noticias (
                        id SERIAL PRIMARY KEY,
                        nombre VARCHAR(120) NOT NULL,
                        descripcion VARCHAR(255),
                        bloques JSONB DEFAULT '[]',
                        creada_por VARCHAR(100),
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    );
                `);
                const plantillasCount = await client.query('SELECT COUNT(*) FROM plantillas_noticias');
                if (parseInt(plantillasCount.rows[0].count, 10) === 0) {
                    console.log('[DB Auto-Init] Inicializando plantillas de noticias por defecto...');
                    const PLANTILLAS_NOTICIAS_SEED = [
                        {
                            nombre: 'Noticia estándar',
                            descripcion: 'Introducción, dato destacado, desarrollo y cierre.',
                            bloques: [
                                { tipo: 'texto', datos: { html: '<p>Escribe aquí la introducción de la noticia (qué, quién, cuándo, dónde y por qué).</p>' } },
                                { tipo: 'aviso', datos: { tipo: 'info', titulo: 'Dato destacado', html: '<p>Frase o cifra clave de la noticia.</p>' } },
                                { tipo: 'encabezado', datos: { nivel: 2, texto: 'Desarrollo' } },
                                { tipo: 'texto', datos: { html: '<p>Detalla los acontecimientos, testimonios y contexto.</p>' } },
                                { tipo: 'encabezado', datos: { nivel: 2, texto: 'Conclusión' } },
                                { tipo: 'texto', datos: { html: '<p>Cierre de la nota o mensaje final para la comunidad.</p>' } }
                            ]
                        },
                        {
                            nombre: 'Comunicado breve',
                            descripcion: 'Mensaje corto con puntos clave.',
                            bloques: [
                                { tipo: 'texto', datos: { html: '<p>Comunicado a la comunidad.</p>' } },
                                { tipo: 'lista', datos: { estilo: 'ul', items: ['Primer punto', 'Segundo punto', 'Tercer punto'] } }
                            ]
                        },
                        {
                            nombre: 'Noticia con testimonio',
                            descripcion: 'Texto, cita textual y cierre.',
                            bloques: [
                                { tipo: 'texto', datos: { html: '<p>Introducción de la noticia.</p>' } },
                                { tipo: 'cita', datos: { html: '<p>Texto de la cita o testimonio.</p>', autor: 'Nombre y cargo' } },
                                { tipo: 'texto', datos: { html: '<p>Cierre de la nota.</p>' } }
                            ]
                        }
                    ];
                    for (const p of PLANTILLAS_NOTICIAS_SEED) {
                        await client.query(
                            'INSERT INTO plantillas_noticias (nombre, descripcion, bloques, creada_por) VALUES ($1, $2, $3, $4)',
                            [p.nombre, p.descripcion, JSON.stringify(p.bloques), 'Sistema']
                        );
                    }
                    console.log('[DB Auto-Init] Plantillas de noticias por defecto creadas.');
                }

                // Configuración editable por el administrador (p. ej. enlace a la intranet antigua).
                await client.query(`
                    CREATE TABLE IF NOT EXISTS configuracion (
                        clave VARCHAR(60) PRIMARY KEY,
                        valor JSONB DEFAULT '{}',
                        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    );
                `);
                await client.query(`
                    INSERT INTO configuracion (clave, valor) VALUES
                    ('intranet_vieja', '{"activo": true, "etiqueta": "Intranet antigua", "url": "http://192.168.40.81/intraweb/", "abrir_nueva": true, "ayuda": "Acceso a la intranet anterior. Solo funciona dentro de la red del Hospital."}'),
                    ('politica_password', '{"activo": true, "limite_ingresos": 5}')
                    ON CONFLICT (clave) DO NOTHING;
                `);

                // 3. Asegurar superusuario inicial con contraseña segura hasheada y cambio obligatorio
                const initialAdminPass = process.env.INITIAL_ADMIN_PASSWORD || 'SantaSofia.2026*';
                const hashedAdminPass = await hashPassword(initialAdminPass);

                const adminRes = await client.query("SELECT id, password, debe_cambiar_password FROM usuarios WHERE LOWER(username) = 'admin'");
                if (adminRes.rows.length === 0) {
                    await client.query(`
                        INSERT INTO usuarios (username, password, nombre, rol, permisos, activo, debe_cambiar_password, password_inicial)
                        VALUES ('admin', $1, 'Super Administrador', 'superuser', '{"secciones":["*"],"categorias_documentos":["*"]}', true, false, true)
                    `, [hashedAdminPass]);
                    console.log('[DB Auto-Init] Superusuario inicial "admin" creado (política de cambio de contraseña por ingresos).');
                } else {
                    const adminUser = adminRes.rows[0];
                    // Contraseña conocida legada que pudo quedar sembrada por seeds.sql antiguos
                    const LEGACY_DEFAULT_PASS = 'SantaSofia.2026*';

                    const matchesConfigured = await verifyPassword(initialAdminPass, adminUser.password);
                    const matchesLegacyDefault = initialAdminPass !== LEGACY_DEFAULT_PASS
                        && await verifyPassword(LEGACY_DEFAULT_PASS, adminUser.password);

                    if (matchesConfigured || matchesLegacyDefault) {
                        await client.query(`
                            UPDATE usuarios 
                            SET password = $1, rol = 'superuser', permisos = '{"secciones":["*"],"categorias_documentos":["*"]}', activo = true, debe_cambiar_password = false, password_inicial = true, ingresos = 0
                            WHERE id = $2
                        `, [hashedAdminPass, adminUser.id]);
                        console.log('[DB Auto-Init] Usuario "admin" reconfigurado con la contraseña inicial (política de cambio por ingresos).');
                    } else {
                        console.log('[DB Auto-Init] Usuario "admin" ya tiene contraseña personalizada; no se modifica.');
                    }
                }

                // 4. Asegurar categorías de documentos
                await client.query(`
                    INSERT INTO categorias_documentos (nombre) VALUES
                    ('Gestión de Calidad'),
                    ('Talento Humano'),
                    ('Jurídica'),
                    ('Contratación')
                    ON CONFLICT (nombre) DO NOTHING;
                `);

                // 4. Asegurar notificaciones iniciales si la tabla está vacía
                const notifCount = await client.query('SELECT COUNT(*) FROM notificaciones');
                if (parseInt(notifCount.rows[0].count, 10) === 0) {
                    console.log('[DB Auto-Init] Inicializando notificaciones por defecto...');
                    await client.query(`
                        INSERT INTO notificaciones (titulo, mensaje, tipo, activa, duracion, fecha_inicio, fecha_fin) VALUES
                        ('Bienvenida', '¡Bienvenido a la nueva Intranet de Santa Sofía!', 'success', true, 8000, '2025-01-01 00:00:00', '2026-12-31 23:59:59'),
                        ('Mantenimiento', 'Mantenimiento programado: El próximo domingo a las 02:00 AM se realizarán ajustes en el servidor.', 'warning', true, 0, '2025-04-07 00:00:00', '2026-12-31 23:59:59');
                    `);
                    console.log('[DB Auto-Init] Notificaciones iniciales creadas.');
                }

                // 5. Asegurar sistemas iniciales si la tabla está vacía
                const sistemasCount = await client.query('SELECT COUNT(*) FROM sistemas');
                if (parseInt(sistemasCount.rows[0].count, 10) === 0) {
                    console.log('[DB Auto-Init] Inicializando aplicativos del sistema...');
                    for (const app of APPS_INITIAL) {
                        await client.query(
                            'INSERT INTO sistemas (id, nombre, descripcion, url, interno, orden) VALUES ($1, $2, $3, $4, $5, $6)',
                            [app.id, app.name, app.description, app.url, app.internalLink || false, app.id]
                        );
                    }
                    await client.query("SELECT setval('sistemas_id_seq', (SELECT MAX(id) FROM sistemas))");
                    console.log('[DB Auto-Init] Aplicativos iniciales registrados.');
                }

                // 6. Asegurar tabla paginas e inicializar páginas por defecto (CMS)
                await client.query(`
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
                `);

                // Columna para el editor de bloques (aplica también a BD ya existentes)
                await client.query("ALTER TABLE paginas ADD COLUMN IF NOT EXISTS bloques JSONB DEFAULT '[]'");

                // Sembrar páginas institucionales (base + agregadas por el CMS) de forma
                // IDEMPOTENTE. Se usa paginas_seed.json (export real de las páginas) si existe;
                // si no, se cae a las páginas base (INITIAL_PAGES).
                // ON CONFLICT (slug) DO NOTHING => nunca sobreescribe páginas ya editadas,
                // pero garantiza que en un despliegue nuevo no falte ninguna página.
                let paginasSeed = INITIAL_PAGES;
                try {
                    const seedPath = path.join(__dirname, 'paginas_seed.json');
                    if (fs.existsSync(seedPath)) {
                        const parsed = JSON.parse(fs.readFileSync(seedPath, 'utf8'));
                        if (Array.isArray(parsed) && parsed.length > 0) {
                            paginasSeed = parsed;
                        }
                    }
                } catch (seedErr) {
                    console.warn('[DB Auto-Init] No se pudo leer paginas_seed.json; usando páginas base:', seedErr.message);
                }

                const pagesBeforeRes = await client.query('SELECT COUNT(*) FROM paginas');
                const pagesBefore = parseInt(pagesBeforeRes.rows[0].count, 10);
                for (const p of paginasSeed) {
                    await client.query(
                        `INSERT INTO paginas (slug, titulo, subtitulo, seccion, contenido, imagen_portada, adjuntos, bloques, publicado, destacado, orden)
                         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
                         ON CONFLICT (slug) DO NOTHING`,
                        [
                            p.slug,
                            p.titulo,
                            p.subtitulo != null ? p.subtitulo : null,
                            p.seccion,
                            p.contenido,
                            p.imagen_portada != null ? p.imagen_portada : null,
                            JSON.stringify(p.adjuntos || []),
                            JSON.stringify(p.bloques || []),
                            p.publicado != null ? p.publicado : true,
                            p.destacado != null ? p.destacado : false,
                            p.orden != null ? p.orden : 0
                        ]
                    );
                }
                const pagesAfterRes = await client.query('SELECT COUNT(*) FROM paginas');
                const pagesAfter = parseInt(pagesAfterRes.rows[0].count, 10);
                console.log(`[DB Auto-Init] Páginas verificadas: ${pagesBefore} → ${pagesAfter} (semilla de ${paginasSeed.length}).`);

                // Secciones del menú de navegación (semilla idempotente que reproduce el menú actual).
                const SECCIONES_SEED = [
                    { slug: 'institucional', nombre: 'Institucional', orden: 1 },
                    { slug: 'procesos', nombre: 'Procesos', orden: 2 },
                    { slug: 'asistencial', nombre: 'Asistencial', orden: 3 },
                    { slug: 'administrativo', nombre: 'Administrativo', orden: 4 },
                    { slug: 'general', nombre: 'Más Secciones', orden: 5 },
                ];
                const MENU_ITEMS_SEED = {
                    institucional: [
                        ['Plataforma Estratégica', '/institucional/plataforma'],
                        ['Historia', '/institucional/historia'],
                        ['Directorio', '/institucional/directorio'],
                    ],
                    procesos: [
                        ['Mapa de Procesos', '/procesos/mapa'],
                        ['Gestión de Calidad', '/procesos/calidad'],
                        ['Seguridad del Paciente', '/procesos/seguridad-paciente'],
                    ],
                    asistencial: [
                        ['Guías de Práctica Clínica', '/gpc'],
                        ['Protocolos', '/asistencial/protocolos'],
                        ['Gestión Biomédica', '/asistencial/biomedica'],
                    ],
                    administrativo: [
                        ['Talento Humano', '/administrativo/talento-humano'],
                        ['Jurídica y Contratación', '/administrativo/juridica'],
                        ['Gestión Financiera', '/administrativo/financiera'],
                    ],
                    general: [],
                };

                for (const s of SECCIONES_SEED) {
                    const insRes = await client.query(
                        `INSERT INTO secciones_menu (slug, nombre, orden, activo)
                         VALUES ($1, $2, $3, TRUE)
                         ON CONFLICT (slug) DO NOTHING
                         RETURNING id`,
                        [s.slug, s.nombre, s.orden]
                    );
                    // Sembrar los enlaces SOLO al crear la sección por primera vez.
                    // Así, si el admin vacía o cambia los enlaces, no se "resucitan" al reiniciar.
                    if (insRes.rows.length > 0) {
                        const secId = insRes.rows[0].id;
                        const items = MENU_ITEMS_SEED[s.slug] || [];
                        let orden = 0;
                        for (const [titulo, url] of items) {
                            await client.query(
                                'INSERT INTO menu_items (seccion_id, titulo, url, orden, activo) VALUES ($1, $2, $3, $4, TRUE)',
                                [secId, titulo, url, orden++]
                            );
                        }
                    }
                }
                const menuCount = await client.query('SELECT COUNT(*) FROM secciones_menu');
                console.log(`[DB Auto-Init] Secciones de menú verificadas: ${menuCount.rows[0].count}.`);

                // 7. Tabla directorio telefónico con columna area
                await client.query(`
                    CREATE TABLE IF NOT EXISTS directorio (
                        id SERIAL PRIMARY KEY,
                        departamento VARCHAR(255) NOT NULL,
                        extension VARCHAR(100) NOT NULL,
                        area VARCHAR(100),
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    );
                `);

                // Agregar columnas si la tabla ya existía sin ellas (antes de crear los índices)
                await client.query(`ALTER TABLE directorio ADD COLUMN IF NOT EXISTS area VARCHAR(100)`);
                await client.query(`ALTER TABLE directorio ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`);

                await client.query(`
                    CREATE INDEX IF NOT EXISTS idx_directorio_area ON directorio(area);
                    CREATE INDEX IF NOT EXISTS idx_directorio_dept ON directorio(departamento);
                `);

                const dirEntries = [
                        ['ACREDITACIÓN', '732', 'Calidad'],
                        ['ADMINISTRACIÓN DE RECURSOS', '8932752', 'Administrativo'],
                        ['ADMINISTRACIÓN DE RECURSOS (AUX)', '520', 'Administrativo'],
                        ['ADMINISTRACION DE TIC\'S-SISTEMAS', '509', 'Sistemas'],
                        ['AGREMIACIÓN SACYL', '027', 'Administrativo'],
                        ['ALMACEN', '623', 'Administrativo'],
                        ['ALMACEN CENTRO CARDIOVASCULAR - HEMODINAMIA', '124', 'Administrativo'],
                        ['AMBULATORIOS', '109', 'Asistencial'],
                        ['ARCHIVO PASIVO', '020', 'Administrativo'],
                        ['ASESOR DE CONTROL INTERNO', '634', 'Administrativo'],
                        ['ASESOR GARANTÍA CALIDAD', '530', 'Calidad'],
                        ['ASESORÍA JURIDICA', '402-432', 'Jurídica'],
                        ['ASESORIA JURIDICA GERENCIA', '531', 'Jurídica'],
                        ['ASIGNACIÓN DE CITAS', '8932643', 'Atención al Usuario'],
                        ['AUDITORÍA CONCURRENTE-CUENTAS MÉDICAS', '037', 'Financiero'],
                        ['AUDITORIA MEDICA - ESTANCIAS-EGRESOS', '024', 'Asistencial'],
                        ['AUTORIZACIONES-AMBULATORIOS', '102', 'Atención al Usuario'],
                        ['CAFETERIA', '006', 'Servicios Generales'],
                        ['CARPA COVID', '514', 'Urgencias'],
                        ['CARTERA', '503', 'Financiero'],
                        ['CENTRAL ADECUACIÓN DE MEDICAMENTOS', '629', 'Farmacia'],
                        ['CENTRAL ESTERILIZACIÓN QUIROFANOS', '223', 'Quirófano'],
                        ['CENTRAL MATERIALES', '216', 'Administrativo'],
                        ['CENTRO CARDIOVASCULAR-HEMODINAMIA FAX', '112', 'Asistencial'],
                        ['CITAS PARTICULARES-VIVIR MEJOR-PREPAGADA', '752', 'Atención al Usuario'],
                        ['COCINA-ECONOMATO', '001', 'Servicios Generales'],
                        ['COMUNICACIÓN Y MERCADEO', '8932751', 'Administrativo'],
                        ['COMUNICACIÓN Y MERCADEO-Oficina', '753', 'Administrativo'],
                        ['CONSOLA', '100', 'Sistemas'],
                        ['CONSULTA EXTERNA', '600', 'Asistencial'],
                        ['CONSULTA EXTERNA-PUESTO ENFERMERIA', '626', 'Asistencial'],
                        ['CONTABILIDAD', '510', 'Financiero'],
                        ['CONTROL INTERNO OFICINA', '627', 'Administrativo'],
                        ['COORDINACIÓN APOYO LOGISTICO', '012', 'Administrativo'],
                        ['COORDINACIÓN CARDIOLOGÍA NO INVASIVA', '018', 'Asistencial'],
                        ['COORDINACIÓN CENTRO CARDIOVASCULAR - HEMODINAMIA', '111', 'Asistencial'],
                        ['COORDINACION DE URGENCIAS', '408', 'Urgencias'],
                        ['COORDINACIÓN DE AUDITORIA MÉDICA', '035', 'Asistencial'],
                        ['COORDINACIÓN DE ENFERMERIA', '016', 'Asistencial'],
                        ['COORDINACIÓN DE PLANEACIÓN E INFORMACIÓN', '517', 'Administrativo'],
                        ['COORDINACION DE URGENCIAS', '408', 'Urgencias'],
                        ['COORDINACIÓN FACTURACION', '1007', 'Financiero'],
                        ['COORDINACIÓN HIGIENE Y MANTENIMIENTO', '044', 'Servicios Generales'],
                        ['COORDINACION IMAGENES DIAGNOSTICAS', '822', 'Diagnósticos'],
                        ['COORDINACIÓN IMÁGENOLOGÍA', '121', 'Diagnósticos'],
                        ['COORDINACIÓN INGENIERÍA BIOMEDICA', '144', 'Biomédica'],
                        ['COORDINACIÓN INVESTIGACIÓN Y ENTRENAMIENTO', '757', 'Educación'],
                        ['COORDINACION INGENIERÍA BIOMEDICA', '144', 'Biomédica'],
                        ['COORDINACIÓN LABORATORIO CLINICO', '428', 'Laboratorio'],
                        ['COORDINACIÓN MENSAJERÍA', '003', 'Administrativo'],
                        ['COORDINACION SERVICIO FARMACEUTICO', '641', 'Farmacia'],
                        ['COORDINACION CENTRO DE CONTACTO', '739', 'Atención al Usuario'],
                        ['COORDINACIÓN CONSULTA EXTERNA', '628', 'Asistencial'],
                        ['COSTOS-PROYECCION OPERACIONAL', '515', 'Financiero'],
                        ['ESTACIÓN DE ENFERMERIA UCI-COVID', '637-720', 'Asistencial'],
                        ['EVENTOS ADVERSOS', '333-038', 'Calidad'],
                        ['FACTURACIÓN AUTORIZACIONES', '004-455', 'Financiero'],
                        ['FACTURACIÓN AUXILIAR SOAT', '110', 'Financiero'],
                        ['FACTURACIÓN CARDIOLOGÍA NO INVASIVA', '017', 'Financiero'],
                        ['FACTURACIÓN CENTRAL', '010-015-009', 'Financiero'],
                        ['FACTURACIÓN CENTRO CARDIOVASCULAR HEMODINAMIA', '122', 'Financiero'],
                        ['FACTURACIÓN INTERMEDIOS B', '127', 'Financiero'],
                        ['FACTURACIÓN PENSIÓN', '212', 'Financiero'],
                        ['FACTURACIÓN QUIROFANOS', '218', 'Financiero'],
                        ['FACTURACIÓN RX-OFICINA', '738', 'Financiero'],
                        ['FACTURACIÓN SALA NORTE', '317', 'Financiero'],
                        ['FACTURACIÓN SALA SUR', '311', 'Financiero'],
                        ['FACTURACIÓN UCI MEDICA', '301', 'Financiero'],
                        ['FACTURACIÓN URGENCIAS', '407', 'Financiero'],
                        ['FACTURACIÓN-GLOSAS Y DEVOLUCIONES', '023', 'Financiero'],
                        ['FARMACIA', '147', 'Farmacia'],
                        ['FARMACIA CENTRAL ADEC. MEDI', '643', 'Farmacia'],
                        ['FARMACIA DISPENSACION', '146', 'Farmacia'],
                        ['FARMACIA FARMACOVIGILANCIA', '149', 'Farmacia'],
                        ['FARMACIA NO POS', '148', 'Farmacia'],
                        ['FARMACIA-BODEGA', '642-644', 'Farmacia'],
                        ['FARMACIA-QUIROFANO', '213', 'Farmacia'],
                        ['FAX', '8932641', 'Administrativo'],
                        ['FINANCIERA', '507', 'Financiero'],
                        ['FINANCIERA (EXTERNA)', '8932649', 'Financiero'],
                        ['FINANCIERA (OFICINA)', '736', 'Financiero'],
                        ['FISIOTERAPIA', '624', 'Asistencial'],
                        ['GARANTIA CALIDAD/SEGURIDAD DEL PACIENTE', '519-539', 'Calidad'],
                        ['GERENCIA', '523', 'Gerencia'],
                        ['GERENCIA SECRETARIA', '502', 'Gerencia'],
                        ['GERENCIA SECRETARIA (EXTERNA)', '8932648', 'Gerencia'],
                        ['GESTIÓN DEL RIESGO', '039', 'Calidad'],
                        ['GESTION DOCUMENTAL CLINICA (ESTADISTICA)', '620-622', 'Administrativo'],
                        ['GESTIÓN DOCUMENTAL ADMINISTRATIVA', '115', 'Administrativo'],
                        ['IMAGENES ECOGRAFIA', '132-130', 'Diagnósticos'],
                        ['IMAGENES ENDOSCOPIA', '120', 'Diagnósticos'],
                        ['INVENTARIOS', '114-758', 'Administrativo'],
                        ['INVESTIGACIÓN Y ENTRENAMIENTO', '756', 'Educación'],
                        ['JEFATURA ADMINISTRACIÓN DE RECURSOS', '512', 'Administrativo'],
                        ['JEFATURA ALMACEN', '633', 'Administrativo'],
                        ['JEFATURA COMUNICACIÓN Y MERCADEO', '750', 'Administrativo'],
                        ['JEFATURA FINANCIERA', '550', 'Financiero'],
                        ['JEFE ENFERMERÍA PENSIÓN', '129', 'Asistencial'],
                        ['JUDICANTE', '404', 'Jurídica'],
                        ['LABORATORIO CLINICO-FAX', '424', 'Laboratorio'],
                        ['LABORATORIO CLINICO-GENERALES', '423', 'Laboratorio'],
                        ['LABORATORIO CLÍNICO-MICROBIOLOGÍA', '425', 'Laboratorio'],
                        ['LABORATORIO CLÍNICO-QUIMICAS', '426', 'Laboratorio'],
                        ['LABORATORIO CLINICO-RECEPCIÓN', '422', 'Laboratorio'],
                        ['LABORATORIO DE EPILEPSIA', '145', 'Laboratorio'],
                        ['LABORATORIO DE HEMATOLOGÍA', '427', 'Laboratorio'],
                        ['LABORATORIO PATOLOGIA', '421', 'Laboratorio'],
                        ['LINEA DE EMERGENCIAS', '444', 'Urgencias'],
                        ['LINEA GRATUITA NACIONAL', '018000413610', 'Urgencias'],
                        ['NUTRICIONISTAS', '036-632', 'Asistencial'],
                        ['PARQUEADERO', '630', 'Servicios Generales'],
                        ['PBX', '8879200-8932750-8932640', 'Central'],
                        ['PENSION', '200', 'Asistencial'],
                        ['PLANEACION E INFORMACION', '506', 'Administrativo'],
                        ['PLANEACIÓN E INFORMACIÓN', '8932646', 'Administrativo'],
                        ['PORTERIA', '500', 'Servicios Generales'],
                        ['PROCEDIMIENTOS DE ENFERMERIA', '615-635', 'Asistencial'],
                        ['PROGRAMACION DE CIRUGIAS - AMBULATORIOS', '105', 'Quirófano'],
                        ['QUIR CENTRAL ESTERILIZACIÓN', '226', 'Quirófano'],
                        ['QUIRÓFANOS', '225', 'Quirófano'],
                        ['RADIOLOGIA CITAS', '123', 'Diagnósticos'],
                        ['RADIOLOGIA TECNICOS', '126', 'Diagnósticos'],
                        ['RECEPCIÓN ADMINISTRATIVA', '118-555-511', 'Administrativo'],
                        ['RECEPCIÓN CONSULTA EXTERNA', '618', 'Asistencial'],
                        ['RECEPCION IMÁGENES DIAGNOSTICAS', '008', 'Diagnósticos'],
                        ['RECUPERACION', '220', 'Asistencial'],
                        ['REFERENCIA Y CONTRA-REFERENCIA', '400', 'Asistencial'],
                        ['REHABILITACIÓN CARDIACA', '619', 'Asistencial'],
                        ['RESONADOR', '021', 'Diagnósticos'],
                        ['SALA NORTE', '316', 'Asistencial'],
                        ['SALA NORTE MÉDICOS', '328', 'Asistencial'],
                        ['SALA SUR', '310', 'Asistencial'],
                        ['SALA SUR MEDICOS', '327-326', 'Asistencial'],
                        ['SERVICIO DE ALIMENTACIÓN-COCINA', '000', 'Servicios Generales'],
                        ['SIAU-ATENCIÓN AL USUARIO', '8932642', 'Atención al Usuario'],
                        ['SIAU/TRABAJO SOCIAL', '723-808', 'Atención al Usuario'],
                        ['SUBDIRECCIÓN CIENTÍFICA OFICINA', '025', 'Gerencia'],
                        ['SUBDIRECTOR CIENTIFICO', '026', 'Gerencia'],
                        ['SUPERVISOR CENTRO CONTACTO', '728', 'Atención al Usuario'],
                        ['TALENTO HUMANO', '501-505', 'Talento Humano'],
                        ['TALENTO HUMANO (EXTERNA)', '8932647', 'Talento Humano'],
                        ['TALENTO HUMANO PSICOLOGA', '526', 'Talento Humano'],
                        ['TALLER DE SISTEMAS', '413-032', 'Sistemas'],
                        ['TALLER ELECTRICOS', '022', 'Mantenimiento'],
                        ['TALLER MANTENIMIENTO BIOMEDICO', '113', 'Biomédica'],
                        ['TARJETA VIVIR MEJOR', '8932645', 'Atención al Usuario'],
                        ['TERAPIA OCUPACIONAL Y FONOAUDIOLOGIA', '735', 'Asistencial'],
                        ['TESORERIA', '504', 'Financiero'],
                        ['TESORERIA (EXTERNA)', '8932753', 'Financiero'],
                        ['TOMOGRAFO', '131', 'Diagnósticos'],
                        ['TUTELAS', '034', 'Jurídica'],
                        ['U.C.I. MÉDICA', '300-302', 'Asistencial'],
                        ['U.C.I. OFICINA', '221', 'Asistencial'],
                        ['U.C.I. QUIRÚRGICA', '222', 'Asistencial'],
                        ['UNIDAD DE CUIDADOS INTERMEDIOS A', '140-141', 'Asistencial'],
                        ['UNIDAD DE CUIDADOS INTERMEDIOS B', '127', 'Asistencial'],
                        ['URGENCIAS', '403-002', 'Urgencias'],
                        ['URGENCIAS (LINEA 2)', '8932644', 'Urgencias'],
                        ['URGENCIAS CONSULTORIO 1', '401', 'Urgencias'],
                        ['URGENCIAS FAX', '406', 'Urgencias'],
                        ['VENTANILLA ÚNICA', '625', 'Administrativo'],
                        ['ZONA DE TRANSITO', '513', 'Administrativo'],
                    ];
                    const dirCount = await client.query('SELECT COUNT(*) FROM directorio');
                    if (parseInt(dirCount.rows[0].count, 10) === 0) {
                        console.log('[DB Auto-Init] Inicializando directorio telefónico...');
                        for (const [dep, ext, area] of dirEntries) {
                            await client.query(
                                'INSERT INTO directorio (departamento, extension, area) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
                                [dep, ext, area]
                            );
                        }
                        console.log('[DB Auto-Init] Directorio telefónico inicializado con éxito.');
                    } else {
                        const missingAreaCount = await client.query('SELECT COUNT(*) FROM directorio WHERE area IS NULL');
                        if (parseInt(missingAreaCount.rows[0].count, 10) > 0) {
                            for (const [dep, , area] of dirEntries) {
                                await client.query(
                                    'UPDATE directorio SET area = $1 WHERE UPPER(TRIM(departamento)) = UPPER($2) AND area IS NULL',
                                    [area, dep]
                                );
                            }
                            console.log('[DB Auto-Init] Áreas del directorio actualizadas.');
                        }
                    }

                // 8. Tabla categorias_documentos e inicialización por defecto
                await client.query(`
                    CREATE TABLE IF NOT EXISTS categorias_documentos (
                        id SERIAL PRIMARY KEY,
                        nombre VARCHAR(120) UNIQUE NOT NULL,
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    );
                `);

                const catCount = await client.query('SELECT COUNT(*) FROM categorias_documentos');
                if (parseInt(catCount.rows[0].count, 10) === 0) {
                    console.log('[DB Auto-Init] Inicializando categorías de documentos...');
                    const initialCats = ['Gestión de Calidad', 'Talento Humano', 'Jurídica', 'Contratación'];
                    for (const catName of initialCats) {
                        await client.query(
                            'INSERT INTO categorias_documentos (nombre) VALUES ($1) ON CONFLICT (nombre) DO NOTHING',
                            [catName]
                        );
                    }
                    console.log('[DB Auto-Init] Categorías de documentos inicializadas con éxito.');
                }

                // 9. Tabla mapa_procesos e inicialización por defecto
                await client.query(`
                    CREATE TABLE IF NOT EXISTS mapa_procesos (
                        id SERIAL PRIMARY KEY,
                        titulo VARCHAR(255) NOT NULL DEFAULT 'Mapa de Procesos',
                        subtitulo VARCHAR(500) DEFAULT 'Visualización de nuestros procesos.',
                        titulo_mapa VARCHAR(255) NOT NULL DEFAULT 'Mapa Interactivo',
                        descripcion_mapa TEXT DEFAULT 'Navega por los procesos Estratégicos, Misionales, de Apoyo y de Evaluación.',
                        imagen_url VARCHAR(500),
                        titulo_pdf VARCHAR(255) NOT NULL DEFAULT 'Caracterización de Procesos',
                        descripcion_pdf TEXT DEFAULT 'Documentos detallados con las entradas, salidas y actividades de cada proceso.',
                        pdf_url VARCHAR(500),
                        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    );
                `);

                const mapaCount = await client.query('SELECT COUNT(*) FROM mapa_procesos');
                if (parseInt(mapaCount.rows[0].count, 10) === 0) {
                    console.log('[DB Auto-Init] Inicializando mapa de procesos por defecto...');
                    await client.query(
                        `INSERT INTO mapa_procesos
                            (titulo, subtitulo, titulo_mapa, descripcion_mapa, imagen_url, titulo_pdf, descripcion_pdf, pdf_url)
                         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
                        [
                            'Mapa de Procesos',
                            'Visualización de nuestros procesos.',
                            'Mapa Interactivo',
                            'Navega por los procesos Estratégicos, Misionales, de Apoyo y de Evaluación.',
                            '/uploads/documents/Mapa-de-procesos%202019.jpg',
                            'Caracterización de Procesos',
                            'Documentos detallados con las entradas, salidas y actividades de cada proceso.',
                            '/uploads/documents/mapa%20de%20procesos-DIC-2019.pdf'
                        ]
                    );
                    console.log('[DB Auto-Init] Mapa de procesos inicializado con éxito.');
                }

                console.log('[DB Auto-Init] ✅ Base de datos completamente inicializada y lista para producción.');
                return; // Éxito
            } finally {
                client.release();
            }
        } catch (err) {
            console.warn(`[DB Auto-Init] Base de datos no disponible aún (${err.message}). Reintentando en ${delayMs / 1000}s...`);
            if (attempts >= maxRetries) {
                console.error('[DB Auto-Init] ❌ No fue posible inicializar la base de datos tras múltiples intentos.', err);
                return;
            }
            await sleep(delayMs);
        }
    }
}

module.exports = initDb;

