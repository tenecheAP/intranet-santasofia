# Documento de Entrega — Nueva Intranet Institucional

**Hospital Departamental Santa Sofía de Caldas**
**Destinatario:** Ing. Luis Fernando — Infraestructura / DevOps
**Proyecto:** Nueva Intranet Institucional (React + Node/Express + PostgreSQL, dockerizado)
**Revisión entregada:** commit `4ad121d` (rama `master`)
**Repositorio:** https://github.com/tenecheAP/intranet-santasofia

> Este documento es la carta de entrega y la guía rápida para poner el sistema en
> producción. El detalle técnico de manifiestos YAML (Secret/ConfigMap, compose de
> referencia) está en el anexo **`ENTREGA_PRODUCCION_KUBERNETES.md`**. El
> procedimiento de respaldo está en **`docs/BACKUP.md`**.

---

## 1. Resumen

La intranet es una aplicación web de 3 componentes:

| Componente | Tecnología | Rol | Persistencia |
| :--- | :--- | :--- | :--- |
| **Frontend** | React (SPA) servido por Nginx | Interfaz de usuario | Ninguna (stateless) |
| **Backend API** | Node.js 20 + Express | Lógica de negocio, autenticación, archivos | Volumen en `/app/uploads` |
| **Base de Datos** | PostgreSQL 15 | Datos institucionales | Volumen en `/var/lib/postgresql/data` |

El backend **auto-inicializa** la base de datos al arrancar (crea el esquema y siembra
datos base). Es decir, PostgreSQL puede iniciar vacío y el sistema queda operativo solo.

---

## 2. Imágenes Docker (Docker Hub — usuario `webmasterss`)

| Imagen | Tags disponibles | Estado |
| :--- | :--- | :--- |
| `webmasterss/intranet-backend` | `latest`, `4ad121d` (revisión actual), `2026-12-11` | Publicada |
| `webmasterss/intranet-frontend` | `latest`, `2026-12-11` | Publicada |
| `postgres` | `15-alpine` (imagen oficial) | Estándar |

**Recomendación:** desplegar con el **tag de versión fijo** (`4ad121d`) y no con
`:latest`, para tener despliegues reproducibles e inmutables.

El frontend resuelve la URL de la API en **tiempo de ejecución** (variable `API_URL`),
así que la misma imagen sirve para cualquier IP sin recompilar. El backend va con
Node.js 20 (ya no usa Node 18, que está en fin de vida).

---

## 3. Puertos y Almacenamiento

| Servicio | Puerto | Expuesto al exterior |
| :--- | :--- | :--- |
| Frontend | 80 (HTTP) | Sí — es el acceso de los usuarios |
| Backend API | 3001 (HTTP) | Según Ingress (interno por defecto) |
| Base de Datos | 5432 (TCP) | **No** — solo red interna |

| Servicio | Ruta interna a persistir | Contenido |
| :--- | :--- | :--- |
| Backend | `/app/uploads` | PDF, noticias, banners, sliders subidos por editores |
| Base de Datos | `/var/lib/postgresql/data` | Datos de PostgreSQL |

Configurar estos dos como volúmenes persistentes (PV/PVC o NFS).

---

## 4. Variables de Entorno

Se entregan en el archivo **`.env.production`** (no está en Git) por canal seguro.
En Kubernetes se reparten así:

**Secret (credenciales):** `POSTGRES_PASSWORD`, `DB_PASSWORD`, `JWT_SECRET`,
`INITIAL_ADMIN_PASSWORD` (+ usuarios `POSTGRES_USER`/`DB_USER`).

**ConfigMap (configuración):** `NODE_ENV=production`, `PORT=3001`, `DB_HOST`,
`DB_PORT=5432`, `DB_NAME=intranet_db`, `SERVER_IP`, `REACT_APP_API_URL`,
`CORS_ORIGINS`.

> **Importante — `CORS_ORIGINS`:** lista separada por comas de los orígenes
> (esquema+host) autorizados a llamar la API desde un navegador. Debe incluir el
> origen del frontend, por ejemplo `http://192.168.43.222`. **No usar `*`.**

El detalle exacto de cada manifiesto está en el anexo `ENTREGA_PRODUCCION_KUBERNETES.md`.

---

## 5. Seguridad (postura actual)

Endurecimientos ya aplicados en esta revisión:

- **CORS restringido:** la API solo acepta peticiones de los orígenes de la lista
  blanca `CORS_ORIGINS`. Un origen no autorizado recibe `403`. Las peticiones sin
  cabecera `Origin` (healthchecks, servidor-a-servidor) se permiten.
- **Límite de intentos de login:** `/auth/login` bloquea con `429` tras 10 intentos
  fallidos por IP en 15 minutos. Los logins correctos no cuentan.
- **Base de datos no expuesta:** PostgreSQL ya no publica el puerto 5432 al exterior;
  solo es alcanzable dentro de la red interna.
- **Endpoints de backup/restore protegidos:** requieren token de superusuario.
- **Cabeceras de seguridad** vía `helmet`.

Recomendaciones abiertas (no bloqueantes) para Infraestructura:
- Poner TLS/HTTPS mediante Ingress o reverse-proxy.
- Backups automáticos programados (ver sección 9).
- Rotación de la contraseña inicial del administrador tras el primer ingreso.

---

## 6. Despliegue

### Opción A — Docker Compose (servidor único)

Archivo de referencia: `docker-compose.prod.yml` (raíz del proyecto). Con `.env`
configurado (a partir de `.env.example`):

```bash
docker compose -f docker-compose.prod.yml up -d
```

### Opción B — Kubernetes

Usar los manifiestos del anexo `ENTREGA_PRODUCCION_KUBERNETES.md` (Secret, ConfigMap,
Deployments y Services). Puntos clave:
- Backend: montar volumen persistente en `/app/uploads`.
- Base de datos: montar volumen persistente en `/var/lib/postgresql/data`; no exponer el 5432.
- Frontend: definir `API_URL` en el Deployment (URL del backend en la red del Hospital).
- Esperar el `readinessProbe` del backend (`GET /health` → 200) antes de exponer el frontend.

### Reconstruir y publicar imágenes (si hay cambios de código)

```bash
./scripts/build-and-push.sh http://192.168.43.222:3001 webmasterss
```
(1.er argumento = URL API del frontend; 2.º = usuario de Docker Hub. Requiere `docker login -u webmasterss`.)

---

## 7. Verificación después del despliegue

| Comprobación | Comando / forma | Resultado esperado |
| :--- | :--- | :--- |
| Backend vivo | `curl -s -o /dev/null -w "%{http_code}" http://<API>:3001/health` | `200` |
| Login funciona | login con usuario `admin` y `INITIAL_ADMIN_PASSWORD` | `200` + token |
| CORS bloquea | petición con `Origin` no listado | `403` |
| Frontend carga | abrir `http://<IP_DEL_FRONTEND>/` | SPA visible, sin errores en consola |

Evidencia de esta revisión (probado contra la imagen publicada + PostgreSQL real):
`health 200` · origen permitido recibe cabecera CORS · origen prohibido `403` ·
intento 11 de login `429`.

---

## 8. Primer acceso

1. Usuario **`admin`** con la contraseña de `INITIAL_ADMIN_PASSWORD`.
2. Al primer ingreso el sistema **obliga** a cambiarla por una personal.
3. El superusuario puede crear cuentas de editor con permisos limitados por sección.

---

## 9. Respaldos

Procedimiento completo en **`docs/BACKUP.md`**. Resumen:

```bash
# Backup de la base de datos (comprimido)
docker compose exec -T db pg_dump -U user_intranet intranet_db | gzip > backup-db-$(date +%Y-%m-%d).sql.gz
```

Estos comandos son manuales; queda pendiente programar backups automáticos
(cron en Linux / Task Scheduler en Windows). Se recomienda: diario la base de datos,
semanal el proyecto, y probar la restauración periódicamente.

---

## 10. Repositorio y flujo de trabajo

- Código: https://github.com/tenecheAP/intranet-santasofia (rama `master`).
- Las imágenes se publican en Docker Hub `webmasterss/intranet-*`.
- Kubernetes lo administra Infraestructura; el equipo de desarrollo entrega solo
  las imágenes Docker y los manifiestos de referencia.

---

*Documento de entrega — revisión `4ad121d`.*
