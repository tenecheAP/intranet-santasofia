# Intranet Santa Sofía — Entrega para Despliegue

**Para:** Ing. Luis Fernando — Infraestructura / DevOps
**Sistema:** Nueva Intranet Institucional
**Repositorio:** https://github.com/tenecheAP/intranet-santasofia

---

## Componentes

| Componente | Imagen | Puerto | Persistencia |
| :--- | :--- | :--- | :--- |
| Frontend (React/Nginx) | `webmasterss/intranet-frontend:latest` | 80 | — |
| Backend (Node 20/Express) | `webmasterss/intranet-backend:latest` | 3001 | `/app/uploads` |
| Base de datos (PostgreSQL 15) | `postgres:15-alpine` | 5432 (solo interno) | `/var/lib/postgresql/data` |

La base de datos no se expone al exterior.
El backend crea el esquema y los datos base solo al arrancar; PostgreSQL puede iniciar vacío.

---

## Variables de entorno

Se entregan en el archivo `.env.production`.

Configuración (ConfigMap): `NODE_ENV=production`, `PORT=3001`, `DB_HOST`,
`DB_PORT=5432`, `DB_NAME=intranet_db`, `SERVER_IP`, `REACT_APP_API_URL`, `CORS_ORIGINS`.

Credenciales (Secret): `POSTGRES_USER`, `POSTGRES_PASSWORD`, `DB_USER`, `DB_PASSWORD`,
`JWT_SECRET`, `INITIAL_ADMIN_PASSWORD`.

`CORS_ORIGINS`: orígenes autorizados a llamar la API, separados por comas
(ej. `http://192.168.43.222`). Debe incluir el origen del frontend. No usar `*`.

`API_URL` (frontend): URL del backend en la red interna. Se define en el Deployment del
frontend; la misma imagen sirve para cualquier IP sin recompilar.

Los YAML de Secret, ConfigMap, Deployments y Services están en `ENTREGA_PRODUCCION_KUBERNETES.md`.

---

## Despliegue (Docker Compose)

```bash
docker compose -f docker-compose.prod.yml up -d
```

Montar volúmenes persistentes en `/app/uploads` (backend) y
`/var/lib/postgresql/data` (base de datos).

---

## Verificación

```bash
curl -s -o /dev/null -w "%{http_code}" http://<API>:3001/health   # esperado: 200
```

Abrir `http://<IP_DEL_FRONTEND>/` y confirmar que carga la intranet.

---

## Primer acceso

Usuario `admin` con la contraseña de `INITIAL_ADMIN_PASSWORD`.
El sistema exige cambiarla en el primer ingreso.

---

## Respaldos

```bash
docker compose exec -T db pg_dump -U user_intranet intranet_db | gzip > backup-db-$(date +%Y-%m-%d).sql.gz
```

Procedimiento completo (backup y restauración) en `docs/BACKUP.md`.
