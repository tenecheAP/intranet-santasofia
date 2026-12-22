const crypto = require('crypto');
const { promisify } = require('util');

// Versión ASÍNCRONA de pbkdf2: NO bloquea el event loop de Node (a diferencia de
// pbkdf2Sync). El coste de cómputo es el mismo, pero se ejecuta en el pool de hilos
// de libuv, así que el servidor sigue atendiendo otras peticiones mientras hashea.
const pbkdf2 = promisify(crypto.pbkdf2);

const ITERATIONS = 10000;
const KEYLEN = 64;
const DIGEST = 'sha512';

/**
 * Genera un hash seguro con sal para una contraseña usando PBKDF2 (SHA-512).
 * @param {string} password
 * @returns {Promise<string>} Formato "salt:hash"
 */
async function hashPassword(password) {
    if (!password) throw new Error('Contraseña requerida para hashing');
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = await pbkdf2(password, salt, ITERATIONS, KEYLEN, DIGEST);
    return `${salt}:${derived.toString('hex')}`;
}

/**
 * Comprueba si una contraseña coincide con el hash almacenado.
 * Soporta hashes seguros y migración suave desde contraseñas legadas en texto plano.
 * @param {string} password Contraseña ingresada por el usuario
 * @param {string} storedHash Hash almacenado en la base de datos
 * @returns {Promise<boolean>}
 */
async function verifyPassword(password, storedHash) {
    if (!password || !storedHash) return false;

    // Si tiene formato salt:hash
    if (storedHash.includes(':')) {
        const [salt, key] = storedHash.split(':');
        const keyBuffer = Buffer.from(key, 'hex');
        const derivedKey = await pbkdf2(password, salt, ITERATIONS, KEYLEN, DIGEST);
        // timingSafeEqual exige igual longitud; si no coincide, no es la contraseña.
        if (derivedKey.length !== keyBuffer.length) return false;
        return crypto.timingSafeEqual(keyBuffer, derivedKey);
    }

    // Compatibilidad legada: comparación en texto plano si no había sido hasheada
    return password === storedHash;
}

module.exports = {
    hashPassword,
    verifyPassword
};
