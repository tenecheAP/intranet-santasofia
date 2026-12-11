const pool = require('../db/pool');

const DEFAULT_MAPA = {
    titulo: 'Mapa de Procesos',
    subtitulo: 'Visualización de nuestros procesos.',
    titulo_mapa: 'Mapa Interactivo',
    descripcion_mapa: 'Navega por los procesos Estratégicos, Misionales, de Apoyo y de Evaluación.',
    imagen_url: '/uploads/documents/Mapa-de-procesos%202019.jpg',
    titulo_pdf: 'Caracterización de Procesos',
    descripcion_pdf: 'Documentos detallados con las entradas, salidas y actividades de cada proceso.',
    pdf_url: '/uploads/documents/mapa%20de%20procesos-DIC-2019.pdf'
};

/** GET /mapa — público */
const getMapa = async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM mapa_procesos ORDER BY id ASC LIMIT 1');
        if (result.rows.length === 0) {
            return res.json(DEFAULT_MAPA);
        }
        res.json(result.rows[0]);
    } catch (error) {
        console.error('[mapa.getMapa]', error);
        res.status(500).json({ error: 'Error al obtener el mapa de procesos' });
    }
};

/** PUT /mapa — protegido (permiso 'mapa' o superuser) */
const updateMapa = async (req, res) => {
    const {
        titulo,
        subtitulo,
        titulo_mapa,
        descripcion_mapa,
        titulo_pdf,
        descripcion_pdf
    } = req.body;

    try {
        const existingResult = await pool.query('SELECT * FROM mapa_procesos ORDER BY id ASC LIMIT 1');
        const current = existingResult.rows[0] || DEFAULT_MAPA;

        const imagenFile = req.files && req.files.imagen ? req.files.imagen[0] : null;
        const pdfFile = req.files && req.files.pdf ? req.files.pdf[0] : null;

        const newImagenUrl = imagenFile
            ? `/uploads/mapa/${imagenFile.filename}`
            : (req.body.imagen_url !== undefined ? req.body.imagen_url : current.imagen_url);

        const newPdfUrl = pdfFile
            ? `/uploads/mapa/${pdfFile.filename}`
            : (req.body.pdf_url !== undefined ? req.body.pdf_url : current.pdf_url);

        if (existingResult.rows.length === 0) {
            const insertRes = await pool.query(
                `INSERT INTO mapa_procesos
                    (titulo, subtitulo, titulo_mapa, descripcion_mapa, imagen_url, titulo_pdf, descripcion_pdf, pdf_url)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
                 RETURNING *`,
                [
                    titulo || current.titulo,
                    subtitulo ?? current.subtitulo,
                    titulo_mapa || current.titulo_mapa,
                    descripcion_mapa ?? current.descripcion_mapa,
                    newImagenUrl,
                    titulo_pdf || current.titulo_pdf,
                    descripcion_pdf ?? current.descripcion_pdf,
                    newPdfUrl
                ]
            );
            return res.json(insertRes.rows[0]);
        }

        const updateRes = await pool.query(
            `UPDATE mapa_procesos
             SET titulo = $1,
                 subtitulo = $2,
                 titulo_mapa = $3,
                 descripcion_mapa = $4,
                 imagen_url = $5,
                 titulo_pdf = $6,
                 descripcion_pdf = $7,
                 pdf_url = $8,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $9
             RETURNING *`,
            [
                titulo || current.titulo,
                subtitulo ?? current.subtitulo,
                titulo_mapa || current.titulo_mapa,
                descripcion_mapa ?? current.descripcion_mapa,
                newImagenUrl,
                titulo_pdf || current.titulo_pdf,
                descripcion_pdf ?? current.descripcion_pdf,
                newPdfUrl,
                current.id
            ]
        );

        res.json(updateRes.rows[0]);
    } catch (error) {
        console.error('[mapa.updateMapa]', error);
        res.status(500).json({ error: 'Error al actualizar el mapa de procesos' });
    }
};

module.exports = { getMapa, updateMapa };

