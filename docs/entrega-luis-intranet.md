# Entrega — Nueva Intranet Hospital Santa Sofía

**Para:** Luis Fernando O. — Infraestructura / Kubernetes
**De:** Pablo (Sistemas — Hospital Santa Sofía)
**Asunto:** Entrega de la nueva Intranet (Docker → Kubernetes). Reemplazo de la intranet actual.

---

## 1. Resumen

La nueva Intranet es una aplicación web de **uso interno del Hospital** compuesta por tres
servicios: frontend (React/Nginx), API backend (Node.js/Express) y base de datos PostgreSQL.

- Reemplaza la intranet actual.
- Acceso **solo desde la red interna** del Hospital.
- Se entrega a nivel **Docker** (imágenes publicadas + archivos de referencia). La adaptación a
  Kubernetes la realizas tú.

## 2. Componentes e imágenes

| Servicio | Imagen | Puerto interno | Notas |
|---|---|---|---|
| Frontend | `webmasterss/intranet-frontend:<tag>` | 80 | Estático (Nginx). Sin persistencia. |
| API backend | `webmasterss/intranet-backend:<tag>` | 3001 | Node.js 20. |
| Base de datos | `postgres:15-alpine` (imagen oficial) | 5432 | PostgreSQL 15. |

> Recomendado desplegar con el **tag de versión** (no `latest`) para poder volver atrás.

## 3. Persistencia (según lo que pediste)

| Servicio | Ruta interna a persistir | Descripción |
|---|---|---|
| Frontend | — | Sin persistencia (archivos estáticos). |
| API backend | `/app/uploads` | Fotos y documentos subidos (páginas, noticias, slider, documentos). |
| Base de datos | `/var/lib/postgresql/data` | Datos de PostgreSQL. |

- El backend **auto-inicializa** el esquema y siembra los datos base al arrancar. Una base
  vacía es suficiente para que funcione.
- Si el backend se ejecuta con **más de una réplica**, `/app/uploads` debe ser un volumen con
  acceso **RWX** (NFS sirve). Con una sola réplica, RWO es suficiente.

## 4. Variables de configuración y secretos

| Variable | Descripción | ¿Secreto? |
|---|---|---|
| `NODE_ENV` | `production` | No |
| `PORT` | Puerto de la API (3001) | No |
| `DB_HOST` / `DB_PORT` | Host y puerto de PostgreSQL | No |
| `DB_NAME` / `DB_USER` | Nombre de BD y usuario | No |
| `DB_PASSWORD` | Contraseña del usuario de BD | **Sí** |
| `POSTGRES_DB` / `POSTGRES_USER` / `POSTGRES_PASSWORD` | Configuración de la imagen postgres | `POSTGRES_PASSWORD` **sí** |
| `JWT_SECRET` | Clave para firmar sesiones (32+ caracteres) | **Sí** |
| `INITIAL_ADMIN_PASSWORD` | Contraseña inicial del usuario `admin` (obliga cambio al primer ingreso) | **Sí** |
| `CORS_ORIGINS` | Origen del frontend permitido por la API | No |
| `API_URL` | URL del backend **vista por el navegador** (se aplica en runtime; no requiere recompilar) | No |

## 5. Salud y verificación

- API backend: `GET /health` → `200` (usar como *liveness/readiness probe*).
- Frontend: `GET /` carga la aplicación.

## 6. Red y acceso

- Uso interno del Hospital.
- Se **reemplaza** la intranet actual: se reasignará el registro DNS **A** `intranet` hacia el
  nuevo punto de entrada. URL prevista: `http://intranet/`.
- El frontend resuelve la URL del backend en **runtime** (variable `API_URL`). Si el frontend y
  la API se sirven bajo el mismo host, se puede dejar `API_URL` vacío y enrutar por el Ingress.

## 7. Archivos de referencia incluidos

- `docker-compose.yml` (desarrollo), `docker-compose.prod.yml` (producción).
- `backend/Dockerfile`, `frontend/Dockerfile`.
- `.env.example` (plantilla de variables; los valores reales van por canal seguro).

## 8. Alcance

- Esta entrega **no incluye** manifiestos de Kubernetes (Deployment/Service/Ingress/PVC/Secret).
  Esa parte la realizas tú a partir de los archivos de referencia.

---

Cualquier duda o si necesitas algún detalle adicional, quedo atento.
