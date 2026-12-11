const pool = require('../db/pool');

/**
 * GET /search?q=termino&limit=5
 * Busca en: paginas, noticias, documentos, directorio, sistemas
 * Devuelve array de resultados agrupados por tipo
 */
const search = async (req, res) => {
    const { q, limit = 5 } = req.query;

    if (!q || q.trim().length < 2) {
        return res.json({ results: [], grouped: {}, total: 0 });
    }

    const term = `%${q.trim().toLowerCase()}%`;
    const lim = Math.min(parseInt(limit, 10) || 5, 20);

    try {
        const sql = `
            (
                SELECT
                    'pagina'    AS type,
                    'Página'    AS type_label,
                    titulo,
                    COALESCE(subtitulo, LEFT(regexp_replace(contenido, '<[^>]+>', '', 'g'), 120)) AS descripcion,
                    slug        AS ref,
                    seccion     AS categoria,
                    created_at
                FROM paginas
                WHERE publicado = true
                  AND (
                    LOWER(titulo)    LIKE $1 OR
                    LOWER(COALESCE(subtitulo, '')) LIKE $1 OR
                    LOWER(contenido) LIKE $1
                  )
                ORDER BY
                    CASE WHEN LOWER(titulo) LIKE $1 THEN 0 ELSE 1 END,
                    visitas DESC
                LIMIT $2
            )

            UNION ALL

            (
                SELECT
                    'noticia'   AS type,
                    'Noticia'   AS type_label,
                    titulo,
                    LEFT(regexp_replace(COALESCE(contenido,''), '<[^>]+>', '', 'g'), 120) AS descripcion,
                    id::text    AS ref,
                    COALESCE(autor, 'Redacción') AS categoria,
                    created_at
                FROM noticias
                WHERE
                    LOWER(titulo)    LIKE $1 OR
                    LOWER(COALESCE(contenido,'')) LIKE $1 OR
                    LOWER(COALESCE(autor,'')) LIKE $1
                ORDER BY
                    CASE WHEN LOWER(titulo) LIKE $1 THEN 0 ELSE 1 END,
                    created_at DESC
                LIMIT $2
            )

            UNION ALL

            (
                SELECT
                    'documento' AS type,
                    'Documento' AS type_label,
                    titulo,
                    COALESCE(categoria, tipo, '') AS descripcion,
                    url         AS ref,
                    COALESCE(categoria, 'General') AS categoria,
                    created_at
                FROM documentos
                WHERE
                    LOWER(titulo)    LIKE $1 OR
                    LOWER(COALESCE(categoria,'')) LIKE $1 OR
                    LOWER(COALESCE(tipo,'')) LIKE $1
                ORDER BY
                    CASE WHEN LOWER(titulo) LIKE $1 THEN 0 ELSE 1 END,
                    created_at DESC
                LIMIT $2
            )

            UNION ALL

            (
                SELECT
                    'directorio'    AS type,
                    'Directorio'    AS type_label,
                    departamento    AS titulo,
                    'Ext. ' || extension AS descripcion,
                    extension       AS ref,
                    COALESCE(area, 'General') AS categoria,
                    created_at
                FROM directorio
                WHERE
                    LOWER(departamento) LIKE $1 OR
                    extension           LIKE $1 OR
                    LOWER(COALESCE(area,'')) LIKE $1
                ORDER BY
                    CASE WHEN LOWER(departamento) LIKE $1 THEN 0 ELSE 1 END,
                    departamento ASC
                LIMIT $2
            )

            UNION ALL

            (
                SELECT
                    'sistema'   AS type,
                    'Sistema'   AS type_label,
                    nombre      AS titulo,
                    LEFT(COALESCE(descripcion,''), 120) AS descripcion,
                    url         AS ref,
                    'Sistema'   AS categoria,
                    created_at
                FROM sistemas
                WHERE (activo IS NULL OR activo = true)
                  AND (
                    LOWER(nombre)       LIKE $1 OR
                    LOWER(COALESCE(descripcion,'')) LIKE $1
                  )
                ORDER BY
                    CASE WHEN LOWER(nombre) LIKE $1 THEN 0 ELSE 1 END,
                    orden ASC
                LIMIT $2
            )

            UNION ALL

            (
                SELECT
                    'pagina'    AS type,
                    'Página'    AS type_label,
                    titulo,
                    descripcion,
                    ref,
                    categoria,
                    CURRENT_TIMESTAMP::timestamp AS created_at
                FROM (
                    VALUES
                        ('Inicio', 'Página principal de la intranet: noticias, anuncios y accesos rápidos.', '/', 'General'),
                        ('Sistemas y Aplicativos', 'Aplicativos y sistemas de información institucionales: Sevenet, Hosvital, Ssofthia y otros.', '/sistemas', 'Sistemas'),
                        ('Mapa de Procesos', 'Mapa de procesos institucional y caracterización de procesos.', '/procesos/mapa', 'Procesos'),
                        ('Directorio Telefónico', 'Extensiones telefónicas y contactos por área y departamento.', '/institucional/directorio', 'Institucional'),
                        ('Indicadores', 'Indicadores de gestión y tableros institucionales.', '/indicadores', 'Procesos'),
                        ('Gestión Documental', 'Documentos, políticas, manuales y archivos institucionales.', '/documental', 'General'),
                        ('Mesa de Ayuda', 'Soporte y gestión de requerimientos tecnológicos.', '/mesa-de-ayuda', 'Sistemas')
                ) AS v(titulo, descripcion, ref, categoria)
                WHERE LOWER(titulo) LIKE $1 OR LOWER(descripcion) LIKE $1
                ORDER BY CASE WHEN LOWER(titulo) LIKE $1 THEN 0 ELSE 1 END
                LIMIT $2
            )
        `;

        const result = await pool.query(sql, [term, lim]);
        const rows = result.rows;

        const grouped = {};
        for (const row of rows) {
            if (!grouped[row.type]) grouped[row.type] = [];
            grouped[row.type].push(row);
        }

        res.json({
            results: rows,
            grouped,
            total: rows.length,
            query: q.trim(),
        });

    } catch (error) {
        console.error('[search]', error);
        res.status(500).json({ error: 'Error en la búsqueda', results: [] });
    }
};

module.exports = { search };
