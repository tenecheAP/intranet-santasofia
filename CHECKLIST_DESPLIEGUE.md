# Checklist de Despliegue — Intranet Santa Sofía

Marca cada punto antes de dar el despliegue por terminado. Cubre Docker Compose
y Kubernetes. Los datos concretos (imágenes, puertos, variables) están en
`ENTREGA_A_LUIS.md`.

---

## A. Antes de desplegar (pre-flight)

- [ ] Código de la revisión a desplegar está commiteado y subido a GitHub (`git status` limpio).
- [ ] Imágenes publicadas en Docker Hub con tag de versión fijo (no solo `latest`):
      `webmasterss/intranet-backend:<tag>` y `webmasterss/intranet-frontend:<tag>`.
- [ ] Confirmado el tag que se va a desplegar (anotarlo aquí: `__________`).
- [ ] Archivo de secretos reales (`.env.production`) disponible y entregado por canal seguro.
- [ ] Valores definidos: `SERVER_IP`, `API_URL`, `CORS_ORIGINS` (con la URL real del frontend).
- [ ] Definida la IP/host con la que los usuarios abrirán la intranet.
- [ ] Definido dónde persisten los datos: `/app/uploads` (backend) y `/var/lib/postgresql/data` (DB).
- [ ] (K8s) Definido el Ingress/host y si habrá TLS.

## B. Configuración en el servidor / cluster

- [ ] `Secret` creado con: `POSTGRES_PASSWORD`, `DB_PASSWORD`, `JWT_SECRET` (32+ caracteres),
      `INITIAL_ADMIN_PASSWORD`, `POSTGRES_USER`, `DB_USER`.
- [ ] `ConfigMap` creado con: `NODE_ENV=production`, `PORT=3001`, `DB_HOST`, `DB_PORT=5432`,
      `DB_NAME=intranet_db`, `SERVER_IP`, `API_URL`, `CORS_ORIGINS`.
- [ ] El frontend recibe `API_URL` apuntando al backend correcto (runtime; sin recompilar).
- [ ] El backend corre con `NODE_ENV=production` (así el CORS queda estricto).
- [ ] Volúmenes persistentes montados (PVC/NFS), no carpetas efímeras del contenedor.
- [ ] La base de datos NO publica el puerto 5432 al exterior.

## C. Despliegue

### Docker Compose
- [ ] `docker compose -f docker-compose.prod.yml up -d`.
- [ ] `.env` (o variables) presente con los valores de producción.

### Kubernetes
- [ ] Aplicar `Secret`, `ConfigMap`, Deployments y Services del anexo.
- [ ] Backend con `readinessProbe` en `GET /health` (que espere a 200 antes de exponer tráfico).
- [ ] Frontend con `API_URL` inyectada por variable de entorno.

## D. Verificación después del despliegue

- [ ] `GET http://<API>:3001/health` responde `200`.
- [ ] Login con `admin` + `INITIAL_ADMIN_PASSWORD` responde `200` y entrega token.
- [ ] Petición con `Origin` no permitido responde `403` (CORS estricto activo).
- [ ] El frontend abre en `http://<IP_DEL_FRONTEND>/` y carga la intranet.
- [ ] Navegar: página dinámica, buscador, directorio, mapa (que carguen datos, sin errores en consola).
- [ ] Consola del navegador sin `ERR_CONNECTION_REFUSED` ni errores de CORS.
- [ ] El límite de login funciona: tras varios intentos fallidos responde `429`.

## E. Primer acceso y seguridad

- [ ] Cambiar la contraseña del `admin` en el primer ingreso (el sistema lo exige).
- [ ] Crear las cuentas de editores necesarias con permisos acotados.
- [ ] Verificar que la API no quede expuesta a internet (solo red interna).

## F. Respaldos y operación

- [ ] Backup manual probado:
      `docker compose exec -T db pg_dump -U user_intranet intranet_db | gzip > backup-db-$(date +%Y-%m-%d).sql.gz`.
- [ ] Programar backup automático (cron en Linux / Task Scheduler en Windows).
- [ ] Probar una restauración en un entorno de prueba (ver `docs/BACKUP.md`).
- [ ] Documentado el procedimiento de rollback: volver a desplegar la imagen del tag anterior
      (`webmasterss/intranet-backend:<tag_anterior>`).

## G. Cierre

- [ ] Tag desplegado registrado: `__________`
- [ ] Fecha de despliegue: `__________`
- [ ] Responsable del despliegue: `__________`
- [ ] Verificación D completada en verde: sí / no
