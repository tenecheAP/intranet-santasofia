#!/bin/sh
# ============================================================================
# Entrypoint del frontend (Nginx) - Intranet Santa Sofía
# ----------------------------------------------------------------------------
# Inyecta la URL de la API en tiempo de EJECUCIÓN escribiendo config.js, para
# no depender de una IP "horneada" en el build. Si no se define API_URL se usa
# REACT_APP_API_URL y, si tampoco, cadena vacía (mismo origen).
# ============================================================================
set -e

API_URL_VALUE="${API_URL:-${REACT_APP_API_URL:-}}"

printf 'window.__APP_CONFIG__ = { API_URL: "%s" };\n' "$API_URL_VALUE" \
  > /usr/share/nginx/html/config.js

echo "[frontend] API_URL inyectada en runtime: '${API_URL_VALUE}'"

exec nginx -g 'daemon off;'
