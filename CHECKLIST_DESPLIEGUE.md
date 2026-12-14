# Checklist de Despliegue — Intranet Santa Sofía

Marca cada punto antes de dar el despliegue por terminado. Todo es con Docker
(motrora se entrega solo imágenes + Docker Compose).

---

## A. Antes de desplegar (pre-flight)

- [ ] Código de la revisión a desplegar está commiteado y subido a GitHub (`git status` limpio).
- [ ] Imágenes publicadas en Docker Hub con tag de versión fijo (no solo `latest`):
      `webmasterss/intranet-backend:<tag>` y `webmasterss/intranet-frontend:<tag>`.
- [ ] Confirmado el tag que se va a desplegar (anotarlo aquí: `__________`).
- [ ] Archivo `.env.production` (con los secretos reales) disponible y entregado por canal seguro.
- [ ] Valores definidos: `SERVER_IP`, `API_URL`, `CORS_ORIGINS` (con la URL real del frontend).
- [ ] Definida la IP/host con la que los usuarios abrirán la intranet.
- [ ] Definido dónde persisten los datos: `/app/uploads` (backend) y `/var/lib/postgresql/data` (DB).

## B. Configuración (.env)

- [ ] Variables presentes: `NODE_ENV=production`, `PORT=3001`, `DB_HOST`, `DB_PORT=5432`,
      `DB_NAME=intranet_db`, `SERVER_IP`, `API_URL`, `CORS_ORIGINS`.
- [ ] Credenciales con valores reales: `POSTGRES_PASSWORD`, `DB_PASSWORD`, `JWT_SECRET` (32+ caracteres),
      `INITIAL_ADMIN_PASSWORD`, y los usuarios.
- [ ] `API_URL` apunta al backend correcto (runtime; sin recompilar).
- [ ] `CORS_ORIGINS` incluye el origen del frontend (no usar `*`).
- [ ] El backend corre con `NODE_ENV=production` (así el CORS queda estricto).

## C. Despliegue

- [ ] `docker compose -f docker-compose.prod.yml up -d`.
- [ ] Volúmenes persistentes montados (no carpetas efímeras del contenedor).
- [ ] La base de datos NO publica el puerto 5432 al exterior.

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
- [ ] Documentado el rollback: volver a desplegar la imagen del tag anterior
      (`webmasterss/intranet-backend:<tag_anterior>`).

## G. Cierre

- [ ] Tag desplegado registrado: `__________`
- [ ] Fecha de despliegue: `__________`
- [ ] Responsable del despliegue: `__________`
- [ ] Verificación D completada en verde: sí / no
