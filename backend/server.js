const dotenv = require('dotenv');
dotenv.config();
const app = require('./src/app');
const initDb = require('./src/db/initDb');

const port = process.env.PORT || 3001;

// Arrancar el servidor Express de inmediato para que el puerto responda siempre
app.listen(port, () => {
    console.log(`🚀 Servidor backend de Intranet Santa Sofía escuchando en el puerto ${port}`);

    // Inicializar y verificar tablas en segundo plano
    initDb().catch(error => {
        console.error('[DB Auto-Init] Error durante la inicialización de la base de datos:', error.message);
    });
});
