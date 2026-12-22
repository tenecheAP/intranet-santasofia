const crypto = require('crypto');

let jwt;
try {
    jwt = require('jsonwebtoken');
} catch (e) {
    console.warn('Advertencia: jsonwebtoken no encontrado, usando implementación nativa crypto (HS256).');
    jwt = null;
}

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_key_santasofia_2026_super_secure';

function base64UrlEncode(str) {
    return Buffer.from(str)
        .toString('base64')
        .replace(/=/g, '')
        .replace(/\+/g, '-')
        .replace(/\//g, '_');
}

function base64UrlDecode(str) {
    str = str.replace(/-/g, '+').replace(/_/g, '/');
    while (str.length % 4) str += '=';
    return Buffer.from(str, 'base64').toString('utf8');
}

function nativeSignJwt(payload, secret, expiresInSeconds = 86400) {
    const header = { alg: 'HS256', typ: 'JWT' };
    const exp = Math.floor(Date.now() / 1000) + expiresInSeconds;
    const fullPayload = { ...payload, exp, iat: Math.floor(Date.now() / 1000) };
    
    const encodedHeader = base64UrlEncode(JSON.stringify(header));
    const encodedPayload = base64UrlEncode(JSON.stringify(fullPayload));
    
    const signature = crypto
        .createHmac('sha256', secret)
        .update(`${encodedHeader}.${encodedPayload}`)
        .digest('base64')
        .replace(/=/g, '')
        .replace(/\+/g, '-')
        .replace(/\//g, '_');
        
    return `${encodedHeader}.${encodedPayload}.${signature}`;
}

function nativeVerifyJwt(token, secret) {
    const parts = token.split('.');
    if (parts.length !== 3) throw new Error('Formato de token inválido');
    
    const [encodedHeader, encodedPayload, signature] = parts;
    const expectedSig = crypto
        .createHmac('sha256', secret)
        .update(`${encodedHeader}.${encodedPayload}`)
        .digest('base64')
        .replace(/=/g, '')
        .replace(/\+/g, '-')
        .replace(/\//g, '_');
        
    if (signature !== expectedSig) {
        throw new Error('Firma de token inválida');
    }
    
    const payload = JSON.parse(base64UrlDecode(encodedPayload));
    if (payload.exp && Math.floor(Date.now() / 1000) > payload.exp) {
        throw new Error('Token expirado');
    }
    
    return payload;
}

/**
 * Genera un token JWT para el usuario autenticado
 */
function generateToken(user) {
    const payload = {
        id: user.id,
        username: user.username,
        nombre: user.nombre,
        rol: user.rol,
        permisos: user.permisos || {},
        debe_cambiar_password: !!user.debe_cambiar_password
    };

    if (jwt) {
        return jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' });
    }
    return nativeSignJwt(payload, JWT_SECRET, 86400);
}

/**
 * Middleware para verificar token en cabecera Authorization: Bearer <token>
 */
function verifyToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Acceso denegado. Se requiere iniciar sesión.' });
    }

    try {
        if (jwt) {
            req.user = jwt.verify(token, JWT_SECRET);
        } else {
            req.user = nativeVerifyJwt(token, JWT_SECRET);
        }
        next();
    } catch (err) {
        return res.status(403).json({ error: 'Token inválido o expirado. Por favor inicia sesión nuevamente.' });
    }
}

/**
 * Middleware: autenticación OPCIONAL. Si hay un token válido deja req.user; si no,
 * continúa como anónimo (no bloquea). Para rutas públicas que cambian según la sesión.
 */
function optionalAuth(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (token) {
        try {
            req.user = jwt ? jwt.verify(token, JWT_SECRET) : nativeVerifyJwt(token, JWT_SECRET);
        } catch (e) { /* token inválido: se trata como anónimo */ }
    }
    next();
}

/**
 * Middleware: Solo permite acceso al superusuario
 */
function requireSuperuser(req, res, next) {
    if (!req.user || req.user.rol !== 'superuser') {
        return res.status(403).json({ error: 'Acceso denegado. Se requieren permisos de Superusuario.' });
    }
    next();
}

/**
 * Middleware: Valida si el usuario tiene permiso para una sección específica
 * @param {string} seccion Nombre de la sección (ej. 'noticias', 'slider', 'documental', etc.)
 */
function requirePermission(seccion) {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ error: 'No autenticado' });
        }

        // El superusuario tiene acceso a todo
        if (req.user.rol === 'superuser') {
            return next();
        }

        const secciones = req.user.permisos?.secciones || [];
        if (secciones.includes('*') || secciones.includes(seccion)) {
            return next();
        }

        return res.status(403).json({
            error: `Acceso denegado. No tienes permisos para gestionar la sección: ${seccion}`
        });
    };
}

module.exports = {
    generateToken,
    verifyToken,
    optionalAuth,
    requireSuperuser,
    requirePermission
};
