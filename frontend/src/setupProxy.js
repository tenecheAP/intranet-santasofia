const { createProxyMiddleware } = require('http-proxy-middleware');

module.exports = function (app) {
  // IMPORTANTE: Dentro de Docker, el backend siempre es 'http://api:3001'
  const apiUrl = 'http://api:3001';

  // Rutas que se reenvían a la API SOLO cuando el frontend usa API_URL vacío
  // (mismo origen). OJO: NO incluir rutas que existan como página de la SPA
  // (p. ej. '/sistemas'), o el dev server las proxya a la API y la página queda en blanco (404).
  app.use(
    ['/auth', '/users', '/pages', '/search', '/mapa', '/directory', '/slider', '/news',
     '/documents', '/categories', '/db', '/analytics', '/notifications',
     '/health', '/uploads'],
    createProxyMiddleware({
      target: apiUrl,
      changeOrigin: true,
      logLevel: 'debug',
      secure: false, // Permitir conexiones HTTP/HTTPS autogestionadas
      xfwd: true     // Pasar las cabeceras de proxy de Docker
    })
  );
};

