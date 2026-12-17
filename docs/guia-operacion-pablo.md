# Guía de operación — Intranet Santa Sofía (para Pablo)

Cómo desplegar, actualizar y respaldar la nueva Intranet. Uso interno del Hospital.
Luis (Kubernetes) despliega la infraestructura; este documento es tu parte.

---

## 1. Qué se entrega y a quién

- **A Luis (infraestructura):** `docker-compose.prod.yml`, los `Dockerfile` (backend y frontend),
  `.env.example` y las imágenes publicadas en Docker Hub. Él las adapta a Kubernetes.
- **A ti (operación):** esta guía + el documento `entrega-luis-intranet.md`.

Servicios: frontend (Nginx, 80) + API (Node, 3001) + PostgreSQL 15.

---

## 2. Antes de desplegar (preparación)

1. **Respalda lo que hay hoy** (para no perder el contenido del CMS, que vive solo en la BD):
   ```bash
   docker compose exec -T db pg_dump -U user_intranet intranet_db \
     | gzip > backup_previa_$(date +%Y%m%d).sql.gz
   ```
2. **Respalda la carpeta de archivos subidos** (`uploads/`): fotos y documentos.
3. **Define con Luis el nombre/DNS** (`intranet`) y confirma que se reasigna el registro A.
   Anota la URL final (p. ej. `http://intranet/`).
4. **Publica las imágenes** con un tag de versión:
   ```bash
   ./scripts/build-and-push.sh http://intranet webmasterss
   ```
   (requiere `docker login -u webmasterss`). Anota el tag publicado.
5. **Entrega a Luis** los archivos y la lista de variables. Los **secretos** (`DB_PASSWORD`,
   `POSTGRES_PASSWORD`, `JWT_SECRET`, `INITIAL_ADMIN_PASSWORD`) por canal seguro, no en el chat.

---

## 3. Día del despliegue — tus pasos

1. Imágenes publicadas (paso 4 de arriba).
2. Entregar archivos + variables a Luis.
3. Luis despliega en Kubernetes y te pasa la **URL/BD** resultante.
4. **Restaurar la base de datos** en el PostgreSQL nuevo desde tu respaldo:
   ```bash
   gunzip -c backup_previa_AAAAAMMDD.sql.gz | \
     docker compose exec -T db psql -U user_intranet -d intranet_db
   ```
   (en Kubernetes, Luis te ayuda a ejecutar el `psql` contra el pod de la BD).
5. **Sincronizar la carpeta de archivos** (`uploads/`) al volumen persistente `/app/uploads`.
6. **Verificar** (ver sección 6).

---

## 4. El botón "Intranet antigua" (transición)

La intranet nueva incluye un botón (icono en el encabezado) que enlaza a la intranet **vieja**.
- Mientras la vieja sigue viva, el botón apunta a su IP: `http://192.168.40.81/intraweb/`
  (funciona antes y después del cambio de DNS).
- Cuando ubiquen la vieja en su destino final, actualiza la URL desde
  **/admin/configuracion** (superusuario).
- Cuando la vieja ya no se use, **desactiva** el botón ahí mismo (no borra nada, solo lo oculta).

---

## 5. Actualizaciones de la aplicación (cómo se harán)

**A. Cambios de código** (frontend/backend):
1. Se desarrolla y prueba en local (Docker de desarrollo).
2. Se reconstruyen y publican las imágenes con un **tag nuevo**:
   `./scripts/build-and-push.sh <API_URL> webmasterss` (p. ej. `v1.1.0`).
3. Se avisa a Luis con el **tag nuevo**; él actualiza la imagen del deployment → *rolling update*
   (sin cortar el servicio).
4. Las **migraciones de BD se aplican solas** al arrancar la API (son idempotentes: agregan
   columnas/tablas si faltan). No hay que tocar la BD a mano.

**B. Cambios de contenido** (páginas, noticias, slider, plantillas, menú):
- Se hacen desde el **panel de administración** de la intranet. **No requieren desplegar nada.**

**Buenas prácticas:**
- Versiona siempre: `v1.0.0`, `v1.0.1`, … Evita depender de `latest` (puede cambiar sin avisar).
- Antes de subir a producción, valida en el entorno de desarrollo/pruebas.
- **Rollback:** si algo falla, se vuelve a desplegar el **tag anterior** (por eso se versiona).

---

## 6. Verificación después de desplegar / actualizar

- [ ] `GET http://<URL-API>/health` → `200`.
- [ ] La intranet abre en el navegador (`http://intranet/`) y navega sin errores.
- [ ] Login de `admin` funciona y aparece el menú de administración.
- [ ] Cargan las páginas, noticias y el slider (contenido real visible).
- [ ] Cambiar la contraseña de `admin` en el primer ingreso.
- [ ] Se puede subir una imagen en una noticia/página (prueba de `uploads`).

---

## 7. Respaldos de la base de datos (plan)

**Qué respaldar:** la base de datos completa **y** la carpeta de archivos (`uploads/`).

**Política sugerida:**
- **Diario automático**, retención 30 días.
- **Semanal**: copia fuera del servidor (NAS u otro equipo).
- **Manual** antes de cada actualización importante o cambio de infraestructura.

**Cómo (Docker/Compose):**
```bash
docker compose exec -T db pg_dump -U user_intranet intranet_db | \
  gzip > respaldos/intranet_$(date +%Y%m%d_%H%M).sql.gz
```
**En Kubernetes:** pedir a Luis un **CronJob** que ejecute el `pg_dump` hacia el volumen NFS
(misma política: diario + retención). El respaldo debe quedar **fuera** del clúster.

**Restaurar (entorno de prueba primero):**
```bash
gunzip -c respaldos/intranet_AAAAAMMDD_HHMM.sql.gz | \
  psql -h <host> -U user_intranet -d intranet_db
```

**Alternativa rápida desde el panel:** el usuario `superuser` puede usar **Exportar Base de Datos**
en el menú de administración (genera un respaldo `.sql`). Útil para un respaldo puntual, pero
**no reemplaza** el respaldo automático programado.

---

## 8. Resumen rápido (checklist)

- [ ] Respaldo de BD + `uploads/` tomado.
- [ ] Imágenes publicadas con tag de versión.
- [ ] Archivos + variables (secretos por canal seguro) entregados a Luis.
- [ ] Despliegue hecho por Luis.
- [ ] BD restaurada y `uploads/` sincronizado.
- [ ] Verificación (sección 6) en verde.
- [ ] Botón "Intranet antigua" apuntando a la vieja.
- [ ] Respaldo automático (diario) activo.
