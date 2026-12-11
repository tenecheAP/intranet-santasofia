// ============================================================================
// URL base de la API resuelta en TIEMPO DE EJECUCIÓN.
// ----------------------------------------------------------------------------
// Permite reutilizar la MISMA imagen del frontend para cualquier IP/puerto,
// sin recompilar. Prioridad:
//   1) window.__APP_CONFIG__.API_URL  -> inyectado por el contenedor al arrancar
//      (ver frontend/docker-entrypoint.sh y public/config.js)
//   2) process.env.REACT_APP_API_URL  -> valor "horneado" en tiempo de build
//   3) ''                             -> mismo origen (útil con proxy/Ingress)
// ============================================================================
const runtimeConfig =
  (typeof window !== 'undefined' && window.__APP_CONFIG__) || {};

const API_URL =
  (runtimeConfig.API_URL && String(runtimeConfig.API_URL).trim()) ||
  process.env.REACT_APP_API_URL ||
  '';

export default API_URL;
