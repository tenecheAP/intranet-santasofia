// Plantillas (presets de bloques) para el editor de páginas.
// Cada plantilla es un arreglo de bloques listos para insertar. No es código ejecutable
// del contenido; el personal del hospital solo elige una y edita los textos.

let seq = 0;
const id = () => `t${Date.now().toString(36)}${(seq++).toString(36)}`;

const b = (tipo, datos) => ({ id: id(), tipo, datos });

export const TIPOS_BLOQUE = [
    { tipo: 'encabezado', nombre: 'Encabezado', grupo: 'basico', icono: 'H' },
    { tipo: 'texto', nombre: 'Texto', grupo: 'basico', icono: '¶' },
    { tipo: 'lista', nombre: 'Lista', grupo: 'basico', icono: '•' },
    { tipo: 'enlace', nombre: 'Enlace', grupo: 'basico', icono: '🔗' },
    { tipo: 'aviso', nombre: 'Aviso', grupo: 'basico', icono: '⚠' },
    { tipo: 'imagen', nombre: 'Imagen', grupo: 'basico', icono: '🖼' },
    { tipo: 'divisor', nombre: 'Separador', grupo: 'basico', icono: '—' },
    { tipo: 'tabla', nombre: 'Tabla', grupo: 'avanzado', icono: '▦' },
    { tipo: 'galeria', nombre: 'Galería de imágenes', grupo: 'avanzado', icono: '▧' },
    { tipo: 'slider', nombre: 'Slider / Carrusel', grupo: 'avanzado', icono: '▤' },
    { tipo: 'acordeon', nombre: 'Acordeón (FAQ)', grupo: 'avanzado', icono: '≡' },
    { tipo: 'columnas', nombre: 'Columnas', grupo: 'avanzado', icono: '▥' },
    { tipo: 'seccion', nombre: 'Sección (subsecciones)', grupo: 'avanzado', icono: '§' },
    { tipo: 'video', nombre: 'Video', grupo: 'avanzado', icono: '▶' },
    { tipo: 'cita', nombre: 'Cita', grupo: 'avanzado', icono: '❝' },
    { tipo: 'html', nombre: 'HTML (avanzado)', grupo: 'avanzado', icono: '</>' }
];

// Bloques nuevos vacíos por tipo (para "Agregar bloque")
export function bloqueVacio(tipo) {
    switch (tipo) {
        case 'encabezado': return b('encabezado', { nivel: 2, texto: 'Nuevo encabezado' });
        case 'texto': return b('texto', { html: '<p>Escribe aquí el contenido…</p>' });
        case 'lista': return b('lista', { estilo: 'ul', items: ['Primer punto', 'Segundo punto'] });
        case 'enlace': return b('enlace', { texto: 'Texto del enlace', url: 'https://', nuevo: true });
        case 'aviso': return b('aviso', { tipo: 'info', titulo: 'Nota', html: '<p>Mensaje importante…</p>' });
        case 'imagen': return b('imagen', { url: '', alt: '', pie: '', ancho: '' });
        case 'divisor': return b('divisor', {});
        case 'tabla': return b('tabla', { columnas: ['Columna 1', 'Columna 2'], filas: [['', '']] });
        case 'galeria': return b('galeria', { columnas: 3, imagenes: [{ url: '', alt: '', pie: '' }] });
        case 'slider': return b('slider', { autoplay: true, slides: [{ url: '', titulo: '', texto: '', enlace: '' }] });
        case 'acordeon': return b('acordeon', { items: [{ titulo: 'Pregunta', html: '<p>Respuesta…</p>' }] });
        case 'columnas': return b('columnas', { n: 2, columnas: [[], []] });
        case 'seccion': return b('seccion', { titulo: 'Nueva sección', nivel: 2, abierto: true, bloques: [] });
        case 'video': return b('video', { url: '' });
        case 'cita': return b('cita', { html: '<p>Texto de la cita…</p>', autor: '' });
        case 'html': return b('html', { codigo: '<div>…</div>' });
        default: return b('texto', { html: '<p></p>' });
    }
}

export const PLANTILLAS = [
    {
        id: 'basica',
        nombre: 'Básica',
        grupo: 'basica',
        descripcion: 'Título, texto, lista y una nota.',
        bloques: [
            b('encabezado', { nivel: 2, texto: 'Título de la sección' }),
            b('texto', { html: '<p>Párrafo introductorio que explica el objetivo de esta sección.</p>' }),
            b('lista', { estilo: 'ul', items: ['Primer aspecto clave', 'Segundo aspecto clave'] }),
            b('aviso', { tipo: 'info', titulo: 'Importante', html: '<p>Información destacada o de contacto.</p>' })
        ]
    },
    {
        id: 'seccion',
        nombre: 'Sección institucional',
        grupo: 'avanzada',
        descripcion: 'Título, texto, dos columnas, tabla de documentos y nota.',
        bloques: [
            b('encabezado', { nivel: 2, texto: 'Título de la sección' }),
            b('texto', { html: '<p>Descripción general del área, servicio o lineamiento.</p>' }),
            b('columnas', {
                n: 2,
                columnas: [
                    [b('encabezado', { nivel: 3, texto: 'Qué es' }), b('texto', { html: '<p>…</p>' })],
                    [b('encabezado', { nivel: 3, texto: 'Objetivos' }), b('lista', { estilo: 'ul', items: ['Objetivo 1', 'Objetivo 2'] })]
                ]
            }),
            b('tabla', { columnas: ['Documento', 'Descripción', 'Enlace'], filas: [['Nombre', 'Breve explicación', 'https://']] }),
            b('aviso', { tipo: 'info', titulo: 'Contacto', html: '<p>Correo o extensión de contacto.</p>' })
        ]
    },
    {
        id: 'recursos',
        nombre: 'Tabla de recursos',
        grupo: 'avanzada',
        descripcion: 'Encabezado, texto y una tabla de documentos.',
        bloques: [
            b('encabezado', { nivel: 2, texto: 'Recursos y documentos' }),
            b('texto', { html: '<p>Documentos y formatos disponibles.</p>' }),
            b('tabla', { columnas: ['Documento', 'Tipo', 'Enlace'], filas: [['', 'PDF', ''], ['', 'DOCX', '']] })
        ]
    },
    {
        id: 'galeria',
        nombre: 'Galería / Slider',
        grupo: 'avanzada',
        descripcion: 'Encabezado, carrusel de imágenes y texto.',
        bloques: [
            b('encabezado', { nivel: 2, texto: 'Galería' }),
            b('slider', { autoplay: true, slides: [{ url: '', titulo: 'Slide 1', texto: '', enlace: '' }, { url: '', titulo: 'Slide 2', texto: '', enlace: '' }] }),
            b('texto', { html: '<p>Descripción de la galería.</p>' })
        ]
    },
    {
        id: 'faq',
        nombre: 'Preguntas frecuentes',
        grupo: 'avanzada',
        descripcion: 'Encabezado y un acordeón con preguntas.',
        bloques: [
            b('encabezado', { nivel: 2, texto: 'Preguntas frecuentes' }),
            b('acordeon', { items: [{ titulo: '¿Pregunta 1?', html: '<p>Respuesta…</p>' }, { titulo: '¿Pregunta 2?', html: '<p>Respuesta…</p>' }] })
        ]
    },
    {
        id: 'subsecciones',
        nombre: 'Sección con subsecciones',
        grupo: 'avanzada',
        descripcion: 'Una sección con título y contenido anidado (subsecciones) debajo.',
        bloques: [
            b('seccion', {
                titulo: 'Título de la sección',
                nivel: 2,
                abierto: true,
                bloques: [
                    b('texto', { html: '<p>Contenido de la sección.</p>' }),
                    b('seccion', {
                        titulo: 'Subsección',
                        nivel: 3,
                        abierto: true,
                        bloques: [b('lista', { estilo: 'ul', items: ['Punto 1', 'Punto 2'] })]
                    })
                ]
            })
        ]
    },
    {
        id: 'blanco',
        nombre: 'Página en blanco',
        grupo: 'basica',
        descripcion: 'Empezar desde cero.',
        bloques: []
    }
];
