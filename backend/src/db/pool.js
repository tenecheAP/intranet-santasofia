const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

// Evita que una conexión inactiva caída (p. ej. al recrear el esquema durante una
// restauración, o por un corte de red) tumbe el proceso con un "Unhandled error event".
pool.on('error', (err) => {
  console.error('Error en conexión inactiva del pool (ignorado):', err.message);
});

module.exports = pool;
