# Ficha Técnica y Declarativos para Despliegue en Producción (Kubernetes)
**Hospital Departamental Santa Sofía de Caldas**  
**Proyecto:** Nueva Intranet Institucional  
**Destinatario:** Ing. Luis Fernando (Infraestructura / DevOps)  

---

## 1. Arquitectura de la Aplicación y Persistencia

| Servicio | Naturaleza | Puerto Interno | Persistencia Requerida (Ruta Interna) | Propósito del Volumen |
| :--- | :--- | :--- | :--- | :--- |
| **Frontend** | Stateless | `80` (HTTP) | Ninguna | Servidor Nginx que entrega la SPA React |
| **Backend API** | Con Persistencia | `3001` (HTTP) | `/app/uploads` | Almacenamiento de archivos PDF, noticias y banners subidos |
| **Base de Datos** | Con Persistencia | `5432` (TCP) | `/var/lib/postgresql/data` | Motor PostgreSQL 15 con el esquema y datos institucionales |

> **Nota para Infraestructura (NFS / StorageClass):**
> Tal como indicaste, el Backend requiere persistencia en la ruta interna `/app/uploads`. Todo el contenido dinámico (documentos de gestión de calidad, resoluciones, imágenes de noticias y sliders) se almacena allí.

---

## 2. Imágenes en Docker Hub

Las imágenes están declaradas para subirse a tu repositorio en Docker Hub:

* **Backend API:** `webmasterss/intranet-backend:latest`
* **Frontend Web:** `webmasterss/intranet-frontend:latest`
* **Base de Datos:** `postgres:15-alpine` (imagen oficial estándar)

> **Estado de publicación (actualizado):** las imágenes ya están publicadas en Docker Hub.
> Además de `:latest` se publicó un tag de versión fijo (inmutable) para despliegues
> reproducibles: `webmasterss/intranet-backend:2026-12-11` y
> `webmasterss/intranet-frontend:2026-12-11`. Se recomienda desplegar con el tag de
> versión y no con `:latest`.
>
> **Auto-inicialización de la base de datos:** la imagen del backend ejecuta
> `initDb` al arrancar (crea/verifica todas las tablas a partir de `schema.sql`,
> siembra el superusuario `admin`, páginas base, directorio, mapa y aplicativos).
> Es decir, la base de datos PostgreSQL puede iniciar vacía y el backend crea la
> estructura sola. No es obligatorio cargar scripts SQL manualmente en el servidor.
>
> **Nota sobre el frontend (URL de la API en runtime):** la imagen del frontend
> resuelve la URL de la API en **tiempo de ejecución**, así que la MISMA imagen
> sirve para cualquier IP/puerto sin recompilar. El contenedor lee la variable de
> entorno `API_URL` al arrancar y la escribe en `config.js`. En Kubernetes basta
> con definir `API_URL` en el Deployment del frontend, por ejemplo:
>
> ```yaml
> env:
>   - name: API_URL
>     value: "http://<IP_QUE_ASIGNE_LUIS>:3001"
> ```
>
> Prioridad de resolución: `API_URL` (runtime) → `REACT_APP_API_URL` (build) →
> vacío (mismo origen, útil detrás de un Ingress). Si no se define `API_URL`, el
> valor por defecto de build es `http://192.168.43.222:3001`.

---

## 3. Variables de Entorno (ConfigMaps vs Secrets)

> **Valores reales ya definidos:** los secretos reales (POSTGRES_PASSWORD,
> DB_PASSWORD, JWT_SECRET, INITIAL_ADMIN_PASSWORD) ya están generados en el
> archivo `.env.production` del proyecto (NO versionado en Git). Entregar ese
> archivo a Infraestructura por canal seguro. Los YAML de abajo son solo el
> formato; sustituir por esos valores.

Para la creación de los manifiestos de Kubernetes (`Secret` y `ConfigMap`):

### A. Kubernetes `Secret` (Datos Sensibles / Credenciales)
```yaml
apiVersion: v1
kind: Secret
metadata:
  name: intranet-secrets
type: Opaque
stringData:
  POSTGRES_USER: "user_intranet"
  POSTGRES_PASSWORD: "Definir_Contrasena_Postgres_Segura_2026*"
  DB_USER: "user_intranet"
  DB_PASSWORD: "Definir_Contrasena_Postgres_Segura_2026*"
  JWT_SECRET: "Definir_Cadena_Criptografica_Larga_De_32_O_Mas_Caracteres_Para_Tokens"
  INITIAL_ADMIN_PASSWORD: "SantaSofia.2026*"
```

### B. Kubernetes `ConfigMap` (Variables de Configuración)
```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: intranet-config
data:
  NODE_ENV: "production"
  PORT: "3001"
  DB_HOST: "intranet-db"          # Nombre del Service interno de PostgreSQL en K8s
  DB_PORT: "5432"
  DB_NAME: "intranet_db"
  # IP o Dominio accesible desde las estaciones de trabajo de la red del Hospital:
  SERVER_IP: "192.168.43.222"
  # URL del backend vista por el navegador. La inyecta el contenedor del
  # frontend al ARRANCAR (runtime) -> cambiar este valor NO requiere recompilar
  # la imagen; basta con reiniciar los pods del frontend.
  API_URL: "http://192.168.43.222:3001"
  # Valor horneado en el build (solo respaldo; API_URL tiene prioridad).
  REACT_APP_API_URL: "http://192.168.43.222:3001"
  # Origenes permitidos por CORS (lista separada por comas). Se lee al ARRANCAR
  # el backend -> cambiarlo NO requiere recompilar; basta con reiniciar el pod.
  # Debe incluir el origen del frontend. No usar "*".
  CORS_ORIGINS: "http://192.168.43.222"
```

---

## 4. Archivo Declarativo de Referencia (Docker Compose Producción)

El archivo **`docker-compose.prod.yml`** se encuentra en la raíz del proyecto y define con precisión los servicios, dependencias, puertos y puntos de montaje:

```yaml
version: '3.8'

services:
  # Base de Datos PostgreSQL
  db:
    image: postgres:15-alpine
    restart: always
    environment:
      POSTGRES_USER: ${POSTGRES_USER:-user_intranet}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
      POSTGRES_DB: ${POSTGRES_DB:-intranet_db}
    # La BD no se publica al exterior: solo red interna de Docker
    expose:
      - "5432"
    volumes:
      - db-data:/var/lib/postgresql/data
      - ./backend/src/db/schema.sql:/docker-entrypoint-initdb.d/1-schema.sql
      - ./backend/src/db/seeds.sql:/docker-entrypoint-initdb.d/2-seeds.sql

  # Backend API
  api:
    image: webmasterss/intranet-backend:latest
    restart: always
    ports:
      - "3001:3001"
    environment:
      NODE_ENV: production
      PORT: 3001
      DB_HOST: db
      DB_PORT: 5432
      DB_USER: ${DB_USER:-user_intranet}
      DB_PASSWORD: ${DB_PASSWORD}
      DB_NAME: ${DB_NAME:-intranet_db}
      JWT_SECRET: ${JWT_SECRET}
      INITIAL_ADMIN_PASSWORD: ${INITIAL_ADMIN_PASSWORD:-SantaSofia.2026*}
    volumes:
      - uploads-data:/app/uploads
    depends_on:
      - db

  # Frontend Nginx
  frontend:
    image: webmasterss/intranet-frontend:latest
    restart: always
    ports:
      - "80:80"
    depends_on:
      - api

volumes:
  db-data:
  uploads-data:
```

---

## 5. Pasos para Compilar y Subir las Imágenes a Docker Hub

Antes de desplegar en Kubernetes, ejecuta estos comandos desde la raíz del proyecto para compilar y publicar las imágenes:

> **Automatizado:** el script `scripts/build-and-push.sh` hace todo esto de una vez,
> con tag de versión incluido. Uso:
> ```bash
> ./scripts/build-and-push.sh http://192.168.43.222:3001 webmasterss
> ```
> (primer argumento = URL de la API que se hornea en el frontend; segundo = usuario de Docker Hub).

### 1. Iniciar sesión en Docker Hub:
```bash
docker login -u webmasterss
```

### 2. Construir las imágenes de producción:
```bash
# Backend
docker build -t webmasterss/intranet-backend:latest ./backend

# Frontend (indicando la IP o URL pública del backend en la red del hospital)
docker build --build-arg REACT_APP_API_URL=http://192.168.43.222:3001 -t webmasterss/intranet-frontend:latest ./frontend
```

### 3. Subir las imágenes a Docker Hub:
```bash
docker push webmasterss/intranet-backend:latest
docker push webmasterss/intranet-frontend:latest
```

---

## 6. Seguridad y Primer Acceso
1. **Contraseña inicial:** El usuario `admin` inicia con la contraseña indicada en `INITIAL_ADMIN_PASSWORD`.
2. **Cambio forzado:** Al ingresar por primera vez, el sistema exige inmediatamente el cambio a una contraseña personal y segura.
3. **Gestión de Usuarios:** El superusuario puede crear cuentas para editores con permisos limitados a ciertas secciones o carpetas documentales específicas.

