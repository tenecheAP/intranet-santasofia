const crypto = require('crypto');

/**
 * Genera un hash seguro con sal para una contraseña usando PBKDF2 (SHA-512)
 * @param {string} password 
 * @returns {string} Formato "salt:hash"
 */
function hashPassword(password) {
    if (!password) throw new Error('Contraseña requerida para hashing');
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha512').toString('hex');
    return `${salt}:${hash}`;
}

/**
 * Comprueba si una contraseña coincide con el hash almacenado.
 * Soporta hashes seguros y migración suave desde contraseñas legadas en texto plano.
 * @param {string} password Contraseña ingresada por el usuario
 * @param {string} storedHash Hash almacenado en la base de datos
 * @returns {boolean}
 */
function verifyPassword(password, storedHash) {
    if (!password || !storedHash) return false;

    // Si tiene formato salt:hash
    if (storedHash.includes(':')) {
        const [salt, key] = storedHash.split(':');
        const keyBuffer = Buffer.from(key, 'hex');
        const derivedKey = crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha512');
        return crypto.timingSafeEqual(keyBuffer, derivedKey);
    }

    // Compatibilidad legada: comparación en texto plano si no había sido hasheada
    return password === storedHash;
}

module.exports = {
    hashPassword,
    verifyPassword
};

