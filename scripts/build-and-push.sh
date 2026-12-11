#!/usr/bin/env bash
# =============================================================================
# Intranet Santa Sofía - Build & Push de imágenes de producción (Docker Hub)
# =============================================================================
# Construye y publica las imágenes que consumirá el despliegue del servidor.
# El backend es autosuficiente (initDb ejecuta schema.sql/seeds.sql al arrancar).
#
# Uso:
#   ./scripts/build-and-push.sh [REACT_APP_API_URL] [DOCKERHUB_USER]
#
# Ejemplos:
#   ./scripts/build-and-push.sh http://192.168.43.222:3001 webmasterss
#
# Requisitos: sesión iniciada en Docker Hub ->  docker login -u webmasterss
# =============================================================================
set -euo pipefail

API_URL="${1:-http://192.168.43.222:3001}"
DOCKERHUB_USER="${2:-webmasterss}"
VERSION_TAG="$(git rev-parse --short HEAD 2>/dev/null || date +%Y%m%d)"

BACKEND_IMAGE="${DOCKERHUB_USER}/intranet-backend"
FRONTEND_IMAGE="${DOCKERHUB_USER}/intranet-frontend"

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "=============================================================="
echo " Build & Push Intranet Santa Sofía"
echo " API URL (horneada en el frontend): $API_URL"
echo " Versión (tag git):                $VERSION_TAG"
echo " Repositorio Docker Hub:           $DOCKERHUB_USER"
echo "=============================================================="

echo
echo ">> Construyendo BACKEND..."
docker build \
  -t "${BACKEND_IMAGE}:latest" \
  -t "${BACKEND_IMAGE}:${VERSION_TAG}" \
  ./backend

echo
echo ">> Construyendo FRONTEND (REACT_APP_API_URL=${API_URL})..."
docker build \
  --build-arg REACT_APP_API_URL="${API_URL}" \
  -t "${FRONTEND_IMAGE}:latest" \
  -t "${FRONTEND_IMAGE}:${VERSION_TAG}" \
  ./frontend

echo
echo ">> Publicando en Docker Hub..."
docker push "${BACKEND_IMAGE}:latest"
docker push "${BACKEND_IMAGE}:${VERSION_TAG}"
docker push "${FRONTEND_IMAGE}:latest"
docker push "${FRONTEND_IMAGE}:${VERSION_TAG}"

echo
echo "OK. Imágenes publicadas:"
echo "  ${BACKEND_IMAGE}:latest  |  ${BACKEND_IMAGE}:${VERSION_TAG}"
echo "  ${FRONTEND_IMAGE}:latest  |  ${FRONTEND_IMAGE}:${VERSION_TAG}"
echo
echo "Recuerda: la base de datos usa postgres:15-alpine (imagen oficial)."
