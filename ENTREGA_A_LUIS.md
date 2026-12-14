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

La base de datos no se expone al exterior. El backend crea el esquema y los datos base
solo al arrancar; PostgreSQL puede iniciar vacío.

---

## Variables de entorno

Se entregan en `.env.production`. Se leen en tiempo de ejecución: para cambiarlas basta
reiniciar el contenedor/pod, sin recompilar las imágenes.

| Variable | Descripción |
| :--- | :--- |
| `NODE_ENV, PORT, DB_HOST, DB_PORT, DB_NAME, SERVER_IP` | Configuración del backend. |
| `API_URL` | URL del backend vista por el navegador (se aplica en runtime, sin recompilar). |
| `CORS_ORIGINS` | Orígenes autorizados, separados por comas; incluir el del frontend. No usar `*`. |
| `POSTGRES_PASSWORD, DB_PASSWORD, JWT_SECRET, INITIAL_ADMIN_PASSWORD` | Credenciales (van en Secret). |

Manifiestos YAML de referencia en `ENTREGA_PRODUCCION_KUBERNETES.md`.

---

## Despliegue (Docker Compose)

```bash
docker compose -f docker-compose.prod.yml up -d
```

Montar volúmenes persistentes en `/app/uploads` (backend) y `/var/lib/postgresql/data`
(base de datos).

---

## Verificación

```bash
curl -s -o /dev/null -w "%{http_code}" http://<API>:3001/health
```

Esperado: 200. Luego abrir `http://<IP_DEL_FRONTEND>/` y confirmar que carga la intranet.

---

## Primer acceso

Usuario `admin` con la contraseña de `INITIAL_ADMIN_PASSWORD`. El sistema exige cambiarla
en el primer ingreso.

---

## Respaldos

```bash
docker compose exec -T db pg_dump -U user_intranet intranet_db \
    | gzip > backup-db-$(date +%Y-%m-%d).sql.gz
```

Procedimiento completo (backup y restauración) en `docs/BACKUP.md`.
