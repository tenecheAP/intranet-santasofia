const { spawn, execFile } = require('child_process');
const path = require('path');
const fs = require('fs');

/**
 * Backup y restauración de la base de datos (solo superusuario).
 *
 * Respaldo: `pg_dump` en SQL plano con --clean --if-exists --no-owner --no-privileges
 *   (se autolimpia: DROP + CREATE + datos) e incluye una cabecera con versión/fecha.
 * Restauración: se ejecuta de forma ATÓMICA sobre un esquema limpio
 *   (DROP SCHEMA public CASCADE + el dump, todo en una sola transacción con
 *   ON_ERROR_STOP). Si algo falla, NO se toca la base. Antes de restaurar se toma
 *   un respaldo de seguridad del estado actual.
 */

const TMP_DIR = path.join('uploads', 'temp');
const APP_VERSION = process.env.APP_VERSION || process.env.GIT_SHA || 'desconocida';

function dbConn() {
    const { DB_USER, DB_NAME, DB_HOST, DB_PORT } = process.env;
    return { user: DB_USER, name: DB_NAME, host: DB_HOST || 'db', port: String(DB_PORT || 5432) };
}

function pgEnv() {
    return { ...process.env, PGPASSWORD: process.env.DB_PASSWORD || '' };
}

function run(cmd, args) {
    return new Promise((resolve, reject) => {
        execFile(cmd, args, { env: pgEnv(), maxBuffer: 64 * 1024 * 1024 }, (err, stdout, stderr) => {
            if (err) reject(Object.assign(err, { stdout, stderr }));
            else resolve({ stdout, stderr });
        });
    });
}

function ensureTmpDir() {
    if (!fs.existsSync(TMP_DIR)) fs.mkdirSync(TMP_DIR, { recursive: true });
}

function safeUnlink(p) {
    try { if (p && fs.existsSync(p)) fs.unlinkSync(p); } catch (e) { /* ignore */ }
}

// ── GET /db/backup — Descargar respaldo ──
const backup = async (req, res) => {
    try {
        const { user, name, host, port } = dbConn();
        if (!user || !name) {
            return res.status(500).json({ error: 'Configuración de base de datos incompleta' });
        }
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const filename = `backup-${name}-${timestamp}.sql`;

        res.setHeader('Content-Type', 'application/sql; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

        // Cabecera identificadora dentro del propio .sql
        res.write(
            `-- ============================================================\n` +
            `-- Respaldo Intranet Santa Sofía\n` +
            `-- Generado: ${new Date().toISOString()}\n` +
            `-- Versión de la app: ${APP_VERSION}\n` +
            `-- Formato: SQL plano con --clean --if-exists (restaurable sobre base existente)\n` +
            `-- ============================================================\n\n`
        );

        const dump = spawn('pg_dump',
            ['-h', host, '-p', port, '-U', user,
             '--clean', '--if-exists', '--no-owner', '--no-privileges', name],
            { env: pgEnv() });

        let stderr = '';
        dump.stderr.on('data', (d) => { stderr += d.toString(); });
        dump.stdout.pipe(res);

        dump.on('error', (error) => {
            console.error('pg_dump error:', error.message);
            if (!res.headersSent) res.status(500).json({ error: 'Error al generar el backup' });
            else res.end();
        });
        dump.on('close', (code) => {
            if (code !== 0) {
                console.error(`pg_dump terminó con código ${code}: ${stderr.trim()}`);
                if (!res.writableEnded) res.end();
            }
        });
    } catch (error) {
        console.error('Backup failed:', error);
        if (!res.headersSent) res.status(500).json({ error: 'Error interno del servidor' });
    }
};

// ── POST /db/restore — Cargar respaldo (atómico) ──
const restore = async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No se ha subido ningún archivo' });
    }
    const filePath = req.file.path;
    const { user, name, host, port } = dbConn();
    if (!user || !name) {
        safeUnlink(filePath);
        return res.status(500).json({ error: 'Configuración de base de datos incompleta' });
    }

    let safetyPath = null;
    try {
        // 1) Validar que el archivo parece un respaldo de ESTA app
        const contenido = fs.readFileSync(filePath, 'utf8');
        if (!contenido || contenido.length < 100) {
            safeUnlink(filePath);
            return res.status(400).json({ error: 'El archivo está vacío o no es un respaldo válido.' });
        }
        const tablasEsperadas = ['paginas', 'usuarios', 'configuracion'];
        const faltan = tablasEsperadas.filter((t) => !new RegExp(`\\b${t}\\b`).test(contenido));
        if (faltan.length) {
            safeUnlink(filePath);
            return res.status(400).json({
                error: `El archivo no parece un respaldo de la intranet (no contiene: ${faltan.join(', ')}).`
            });
        }

        ensureTmpDir();

        // 2) Respaldo de seguridad del estado ACTUAL (por si hay que volver)
        const stamp = new Date().toISOString().replace(/[:.]/g, '-');
        safetyPath = path.join(TMP_DIR, `pre-restore-${name}-${stamp}.sql`);
        const previo = await run('pg_dump',
            ['-h', host, '-p', port, '-U', user,
             '--clean', '--if-exists', '--no-owner', '--no-privileges', name]);
        fs.writeFileSync(safetyPath, previo.stdout);

        // 3) Aplicar ATÓMICAMENTE sobre un esquema limpio:
        //    DROP SCHEMA public CASCADE + el dump, todo en UNA transacción.
        //    Así funciona igual con respaldos nuevos (--clean) o viejos (sin DROP).
        const combinedPath = path.join(TMP_DIR, `apply-${stamp}.sql`);
        fs.writeFileSync(combinedPath,
            'DROP SCHEMA IF EXISTS public CASCADE;\nCREATE SCHEMA public;\n' + contenido);

        try {
            await run('psql', ['-h', host, '-p', port, '-U', user, '-d', name,
                '--single-transaction', '-v', 'ON_ERROR_STOP=1', '-f', combinedPath]);
        } finally {
            safeUnlink(combinedPath);
        }

        safeUnlink(filePath);
        return res.json({
            message: 'Base de datos restaurada correctamente.',
            respaldo_previo: path.basename(safetyPath)
        });
    } catch (error) {
        console.error('Restore failed:', error.message);
        safeUnlink(filePath);
        return res.status(500).json({
            error: 'Error al restaurar la base de datos. No se aplicaron cambios (la base quedó intacta).',
            details: (error.stderr || error.message || '').toString().slice(0, 1000),
            respaldo_previo: safetyPath ? path.basename(safetyPath) : null
        });
    }
};

module.exports = { backup, restore };
