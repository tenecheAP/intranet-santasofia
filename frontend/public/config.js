// Valor por defecto para desarrollo / compilación local.
// En el contenedor de PRODUCCIÓN este archivo se REESCRIBE al arrancar
// (ver frontend/docker-entrypoint.sh) con el valor de la variable de entorno
// API_URL, de modo que la imagen sirve para cualquier IP sin recompilar.
window.__APP_CONFIG__ = { API_URL: "" };
