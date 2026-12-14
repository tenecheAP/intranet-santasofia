const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const routes = require('./routes');
const path = require('path');
const fs = require('fs');

const app = express();

// Asegurar que existen las carpetas de subida
const uploadDirs = [
    path.join(__dirname, '../uploads'),
    path.join(__dirname, '../uploads/documents'),
    path.join(__dirname, '../uploads/sliders'),
    path.join(__dirname, '../uploads/pages'),
    path.join(__dirname, '../uploads/mapa'),
    path.join(__dirname, '../uploads/temp')
];
uploadDirs.forEach(dir => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
});

app.use(helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// --- CORS -----------------------------------------------------------------
// En PRODUCCION solo se permiten los origenes de la lista blanca CORS_ORIGINS
// (o, si no se define, localhost + la IP de SERVER_IP). Un origen no permitido
// recibe 403.
// En DESARROLLO (NODE_ENV != 'production') se permite cualquier origen, para no
// depender de la IP/puerto de cada máquina al programar.
// Las peticiones sin cabecera Origin (curl, healthchecks, server-to-server) se
// permiten siempre.
const isProduction = process.env.NODE_ENV === 'production';

const corsOriginsEnv = (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

const defaultOrigins = [
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://localhost',
    'http://127.0.0.1'
];
if (process.env.SERVER_IP) {
    defaultOrigins.push(`http://${process.env.SERVER_IP}`);
    defaultOrigins.push(`http://${process.env.SERVER_IP}:80`);
}

const allowedOrigins = corsOriginsEnv.length > 0 ? corsOriginsEnv : defaultOrigins;

app.use(cors({
    origin(origin, callback) {
        // Sin Origin (curl, healthchecks, server-to-server): siempre permitido.
        if (!origin) return callback(null, true);
        // Desarrollo: permisivo (cualquier origen).
        if (!isProduction) return callback(null, true);
        // Producción: solo lista blanca.
        if (allowedOrigins.includes(origin)) return callback(null, true);
        const err = new Error(`Origen no permitido por CORS: ${origin}`);
        err.status = 403;
        return callback(err);
    },
    credentials: true
}));
app.use(express.json());
app.use(morgan('dev'));

app.use('/uploads', express.static(path.join(__dirname, '../uploads')));
app.use('/sliders', express.static(path.join(__dirname, '../uploads/sliders')));
app.use('/', routes);

// Manejador de errores: responde 403 (JSON) a los rechazos de CORS y delega
// el resto al manejador por defecto de Express.
app.use((err, req, res, next) => {
    if (err && typeof err.message === 'string' && err.message.startsWith('Origen no permitido por CORS')) {
        return res.status(403).json({ error: 'Origen no permitido por CORS.' });
    }
    return next(err);
});

module.exports = app;
