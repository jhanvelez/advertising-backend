# Advertising Backend - Documentacion de la API

API REST para administrar publicidad en pantallas verticales. El panel web
gestiona usuarios, centros comerciales, pantallas y campanas; la aplicacion
Electron instalada en cada maquina consulta su lista de reproduccion y descarga
los archivos (imagenes **y** videos).

- **Base URL**: `http://localhost:3000` (produccion: valor de `PUBLIC_BASE_URL`)
- **Prefijo**: `/api/v1`
- **Formato**: JSON UTF-8 (excepto la subida y la descarga de archivos)
- **Fechas**: ISO-8601 en UTC (`2026-08-24T15:00:00.000Z`)

---

## 1. Convenciones

### 1.1 Respuestas

Toda respuesta correcta viaja envuelta en `data`, con `meta` opcional:

```json
{
  "data": { "id": "..." },
  "meta": { "pagination": { "total": 42, "page": 1, "perPage": 20, "totalPages": 3 } }
}
```

Los errores usan siempre la misma forma:

```json
{
  "error": {
    "code": "CAMPAIGN_NOT_FOUND",
    "message": "Campana con identificador \"...\" no existe",
    "details": { "resource": "Campana" }
  }
}
```

| Codigo HTTP | Cuando ocurre                                                        |
| ----------- | -------------------------------------------------------------------- |
| 200 / 201   | Operacion correcta / recurso creado                                   |
| 204         | Operacion correcta sin cuerpo (borrados, logout, cambio de contrasena)|
| 400         | Datos invalidos (`VALIDATION_ERROR`, `MALFORMED_JSON`)                |
| 401         | Falta el token o no es valido                                         |
| 403         | Autenticado pero sin permisos (`INSUFFICIENT_ROLE`)                   |
| 404         | El recurso no existe                                                  |
| 405         | Metodo no soportado en esa ruta                                       |
| 409         | Conflicto de unicidad (`EMAIL_ALREADY_REGISTERED`, ...)               |
| 413         | Archivo mas grande que `MAX_UPLOAD_BYTES` (`MEDIA_TOO_LARGE`)         |
| 422         | Regla de negocio violada (`INVALID_STATUS_TRANSITION`, ...)           |
| 500         | Error inesperado                                                      |

### 1.2 Autenticacion

Existen dos identidades distintas:

| Identidad   | Encabezado                      | La usa                                  |
| ----------- | ------------------------------- | --------------------------------------- |
| Usuario     | `Authorization: Bearer <token>` | Panel administrativo                    |
| Pantalla    | `X-Device-Key: <apiKey>`        | Aplicacion Electron de cada pantalla     |

El access token es un JWT HS256 de vida corta (`ACCESS_TOKEN_TTL_MINUTES`, 15
por defecto). El refresh token es un secreto opaco de 30 dias del que la base
solo guarda su hash SHA-256; cada refresco **rota** el token y revoca el anterior.

### 1.3 Roles

| Rol       | Permisos                                                                 |
| --------- | ------------------------------------------------------------------------ |
| `ADMIN`   | Todo, incluida la gestion de usuarios                                     |
| `MANAGER` | Campanas, archivos, pantallas y centros comerciales (sin usuarios)        |
| `VIEWER`  | Solo lectura                                                              |

### 1.4 Paginacion y filtros

Los listados aceptan `?page=1&perPage=20` (maximo `perPage=100`) y devuelven el
bloque `meta.pagination`.

---

## 2. Puesta en marcha

```bash
cp .env.example .env          # ajuste DATABASE_URL y JWT_SECRET
npm install
npm run db:migrate            # crea el esquema
npm run db:seed               # crea el primer ADMIN (BOOTSTRAP_ADMIN_*)
npm run dev                   # http://localhost:3000
```

Con Docker:

```bash
docker compose up -d --build
docker compose exec backend node scripts/migrate.mjs
docker compose exec backend node scripts/seed.mjs
```

> El servicio `backend` publica el puerto `3245` hacia el host y monta
> `./storage` para conservar los archivos subidos entre despliegues.

Variables relevantes (`.env.example` las documenta todas):

| Variable                   | Descripcion                                             |
| -------------------------- | ------------------------------------------------------- |
| `DATABASE_URL`             | Cadena de conexion a PostgreSQL                          |
| `JWT_SECRET`               | Clave HS256, minimo 32 caracteres                        |
| `ACCESS_TOKEN_TTL_MINUTES` | Vida del access token (15)                               |
| `REFRESH_TOKEN_TTL_DAYS`   | Vida del refresh token (30)                              |
| `STORAGE_DIR`              | Carpeta de imagenes y videos (`./storage/media`)         |
| `MAX_UPLOAD_BYTES`         | Tamano maximo por archivo (500 MB)                       |
| `PUBLIC_BASE_URL`          | Prefijo de las URLs de descarga que recibe el reproductor|
| `CORS_ALLOWED_ORIGINS`     | `*` o lista separada por comas                           |

---

## 3. Salud

### `GET /api/health`

Sin autenticacion. Responde `200` si la base responde y `503` si no.

```json
{ "data": { "status": "ok", "database": "up", "timestamp": "2026-08-24T15:00:00.000Z" } }
```

---

## 4. Autenticacion

### `POST /api/v1/auth/register`

Registro de arranque: **solo funciona mientras no exista ningun usuario** y crea
un `ADMIN`. Despues devuelve `403 REGISTRATION_CLOSED` y las altas se hacen con
`POST /api/v1/users`.

```json
{ "email": "admin@ecored.com", "name": "Administrador", "password": "Admin12345" }
```

Respuesta `201`: la misma sesion que devuelve el login.

### `POST /api/v1/auth/login`

```json
{ "email": "admin@ecored.com", "password": "Admin12345" }
```

Respuesta `200`:

```json
{
  "data": {
    "user": {
      "id": "6f1c...", "email": "admin@ecored.com", "name": "Administrador",
      "role": "ADMIN", "status": "ACTIVE",
      "createdAt": "2026-08-24T14:00:00.000Z",
      "updatedAt": "2026-08-24T14:00:00.000Z", "deletedAt": null
    },
    "tokens": {
      "accessToken": "eyJhbGciOiJIUzI1NiIs...",
      "tokenType": "Bearer",
      "expiresIn": 900,
      "expiresAt": "2026-08-24T15:15:00.000Z",
      "refreshToken": "9Xk3...",
      "refreshTokenExpiresAt": "2026-09-23T15:00:00.000Z"
    }
  }
}
```

Errores: `401 INVALID_CREDENTIALS`, `401 ACCOUNT_SUSPENDED`.

### `POST /api/v1/auth/refresh`

```json
{ "refreshToken": "9Xk3..." }
```

Devuelve una sesion nueva y **anula** el refresh token enviado.
Error: `401 INVALID_REFRESH_TOKEN`.

### `POST /api/v1/auth/logout`

```json
{ "refreshToken": "9Xk3..." }
```

Con `{ "allDevices": true }` (requiere `Authorization`) cierra todas las sesiones
del usuario. Responde `204` y es idempotente.

### `GET /api/v1/auth/me`

Devuelve el usuario del token. Requiere `Authorization`.

### `PATCH /api/v1/auth/me/password`

```json
{ "currentPassword": "Admin12345", "newPassword": "NuevaClave2026" }
```

Responde `204` y revoca todas las sesiones activas.
Error: `401 INVALID_CURRENT_PASSWORD`.

> Politica de contrasenas: 8 a 128 caracteres, con al menos una letra y un numero.

---

## 5. Usuarios (`ADMIN`)

| Metodo   | Ruta                            | Descripcion                          |
| -------- | ------------------------------- | ------------------------------------ |
| `GET`    | `/api/v1/users`                 | Listado paginado                     |
| `POST`   | `/api/v1/users`                 | Alta                                 |
| `GET`    | `/api/v1/users/{id}`            | Detalle                              |
| `PATCH`  | `/api/v1/users/{id}`            | Edicion                              |
| `PATCH`  | `/api/v1/users/{id}/password`   | Reinicio administrativo de contrasena|
| `DELETE` | `/api/v1/users/{id}`            | Baja logica                          |

**Filtros de listado**: `search` (nombre o correo), `role`, `status`,
`includeDeleted=true`.

**Alta** (`POST`):

```json
{ "email": "operador@ecored.com", "name": "Operador", "password": "Clave12345", "role": "MANAGER" }
```

**Edicion** (`PATCH`, todos los campos opcionales):

```json
{ "name": "Operador Norte", "role": "VIEWER", "status": "SUSPENDED" }
```

**Reinicio de contrasena** (`PATCH .../password`): `{ "newPassword": "OtraClave2026" }` -> `204`.

Reglas protegidas:

- `LAST_ADMIN_PROTECTED` (422): no se puede eliminar, suspender ni degradar al ultimo administrador activo.
- `CANNOT_DELETE_SELF` (422): un administrador no puede eliminar su propia cuenta.
- `EMAIL_ALREADY_REGISTERED` (409).

---

## 6. Centros comerciales (`/venues`)

Lectura: cualquier usuario. Escritura: `MANAGER` o superior.

| Metodo   | Ruta                    | Descripcion              |
| -------- | ----------------------- | ------------------------ |
| `GET`    | `/api/v1/venues`        | Listado (`search`)       |
| `POST`   | `/api/v1/venues`        | Alta                     |
| `GET`    | `/api/v1/venues/{id}`   | Detalle                  |
| `PATCH`  | `/api/v1/venues/{id}`   | Edicion                  |
| `DELETE` | `/api/v1/venues/{id}`   | Baja logica              |

```json
{ "name": "Centro Mayor", "address": "Cra 45 #22-14", "city": "Bogota" }
```

`DELETE` devuelve `422 VENUE_HAS_SCREENS` si todavia tiene pantallas asociadas.

---

## 7. Pantallas (`/screens`)

Cada pantalla representa una maquina con la aplicacion Electron instalada.

| Metodo   | Ruta                             | Descripcion                          |
| -------- | -------------------------------- | ------------------------------------ |
| `GET`    | `/api/v1/screens`                | Listado (`search`, `venueId`, `status`) |
| `POST`   | `/api/v1/screens`                | Alta (devuelve la `apiKey`)          |
| `GET`    | `/api/v1/screens/{id}`           | Detalle                              |
| `PATCH`  | `/api/v1/screens/{id}`           | Edicion                              |
| `POST`   | `/api/v1/screens/{id}/api-key`   | Rotar la llave del dispositivo       |
| `DELETE` | `/api/v1/screens/{id}`           | Baja logica                          |

**Alta**:

```json
{
  "venueId": "b2c1...",
  "name": "Pantalla entrada norte",
  "orientation": "PORTRAIT",
  "resolution": { "width": 1080, "height": 1920 }
}
```

Respuesta `201`:

```json
{
  "data": {
    "screen": {
      "id": "9a77...", "venueId": "b2c1...", "name": "Pantalla entrada norte",
      "orientation": "PORTRAIT", "resolution": { "width": 1080, "height": 1920 },
      "status": "ACTIVE", "lastSeenAt": null,
      "createdAt": "...", "updatedAt": "...", "deletedAt": null
    },
    "apiKey": "n5Qw...C7"
  },
  "meta": { "warning": "Guarde la apiKey: no vuelve a mostrarse." }
}
```

> La `apiKey` se muestra **una sola vez**; en la base solo queda su hash. Si se
> pierde, use `POST /api/v1/screens/{id}/api-key` (invalida la anterior).
> Estados: `ACTIVE` (unica que recibe playlist), `MAINTENANCE`, `DISABLED`.

---

## 8. Archivos: imagenes y videos (`/media`)

El contenido se sube **antes** de crear la campana y queda como recurso
reutilizable e inmutable; para cambiarlo se sube otro archivo y se reapunta la
campana (`mediaAssetId`).

Formatos aceptados: `image/jpeg`, `image/png`, `image/webp`, `image/gif`,
`image/avif`, `video/mp4`, `video/webm`, `video/quicktime`, `video/x-matroska`.

### `POST /api/v1/media` (`MANAGER`)

Admite dos formas de envio:

**a) `multipart/form-data`** - comodo desde el panel:

| Campo             | Obligatorio | Descripcion                                   |
| ----------------- | ----------- | --------------------------------------------- |
| `file`            | si          | El archivo                                    |
| `durationSeconds` | no          | Duracion real del video (la calcula el cliente)|
| `width`, `height` | no          | Resolucion del contenido                      |

```bash
curl -X POST http://localhost:3000/api/v1/media \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@promo.mp4" \
  -F "durationSeconds=32"
```

**b) Cuerpo binario crudo** - recomendado para videos grandes, se escribe en
disco en streaming sin cargarlo en memoria:

```bash
curl -X POST http://localhost:3000/api/v1/media \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: video/mp4" \
  -H "X-File-Name: promo.mp4" \
  -H "X-Duration-Seconds: 32" \
  --data-binary @promo.mp4
```

Respuesta `201`:

```json
{
  "data": {
    "id": "3d90...", "type": "VIDEO", "mimeType": "video/mp4",
    "originalName": "promo.mp4", "sizeBytes": 18344021,
    "checksumSha256": "9f2b...", "durationSeconds": 32,
    "width": null, "height": null,
    "path": "/api/v1/media/3d90.../content",
    "downloadUrl": "http://localhost:3000/api/v1/media/3d90.../content",
    "createdAt": "2026-08-24T15:02:00.000Z"
  }
}
```

Errores: `400 UNSUPPORTED_MEDIA_TYPE`, `400 MISSING_FILE`, `413 MEDIA_TOO_LARGE`.

### `GET /api/v1/media/{id}/content`

Descarga o reproduce el archivo. Acepta **token de usuario o llave de pantalla**.

- `ETag` = checksum SHA-256 -> envie `If-None-Match` y reciba `304` si no cambio.
- Soporta `Range` (`206 Partial Content`) para videos.
- `?download=true` agrega `Content-Disposition: attachment`.

```bash
curl -H "X-Device-Key: $API_KEY" \
     -o promo.mp4 \
     "http://localhost:3000/api/v1/media/3d90.../content?download=true"
```

### `DELETE /api/v1/media/{id}` (`MANAGER`)

Borra el metadato y el binario. Devuelve `422 MEDIA_IN_USE` si alguna campana
vigente lo referencia.

---

## 9. Campanas (`/campaigns`)

Lectura: cualquier usuario. Escritura: `MANAGER` o superior.

### Catalogo de valores

| Campo                    | Valores                                                                                    |
| ------------------------ | ------------------------------------------------------------------------------------------ |
| `targetGender`           | `MALE` (Hombre), `FEMALE` (Mujer), `ALL` (Todos)                                            |
| `ageGroups`              | `KIDS` (0-12), `YOUTH` (13-25), `ADULTS` (26-55), `SENIORS` (56+) o `ALL` (expande a las 4) |
| `status`                 | `DRAFT`, `SCHEDULED` (Programada), `ACTIVE`, `PAUSED`, `ARCHIVED`                            |
| `availability` (calculado)| `AVAILABLE`, `PENDING`, `EXPIRED`, `INACTIVE`                                              |
| `priority`               | Entero -100..100 (mayor primero en la playlist)                                             |
| `displayDurationSeconds` | 1..3600. Para video se usa la duracion real del archivo si se conoce                        |

Transiciones de estado permitidas:

```
DRAFT     -> SCHEDULED | ACTIVE | ARCHIVED
SCHEDULED -> ACTIVE | PAUSED | DRAFT | ARCHIVED
ACTIVE    -> PAUSED | SCHEDULED | ARCHIVED
PAUSED    -> ACTIVE | SCHEDULED | ARCHIVED
ARCHIVED  -> DRAFT
```

Una transicion no contemplada devuelve `422 INVALID_STATUS_TRANSITION`.

### `POST /api/v1/campaigns`

```json
{
  "name": "Promocion regreso a clases",
  "description": "Video vertical 15s para centro comercial norte",
  "mediaAssetId": "3d90...",
  "targetGender": "ALL",
  "ageGroups": ["ALL"],
  "screenIds": ["9a77...", "1b52..."],
  "startsAt": "2026-09-01T05:00:00.000Z",
  "endsAt": "2026-09-30T04:59:59.000Z",
  "status": "SCHEDULED",
  "priority": 10,
  "displayDurationSeconds": 15
}
```

Respuesta `201`:

```json
{
  "data": {
    "id": "c41f...",
    "name": "Promocion regreso a clases",
    "description": "Video vertical 15s para centro comercial norte",
    "status": "SCHEDULED",
    "statusLabel": "Programada",
    "availability": "PENDING",
    "priority": 10,
    "displayDurationSeconds": 15,
    "targeting": {
      "gender": "ALL",
      "ageGroups": ["KIDS", "YOUTH", "ADULTS", "SENIORS"],
      "coversAllAgeGroups": true
    },
    "schedule": {
      "startsAt": "2026-09-01T05:00:00.000Z",
      "endsAt": "2026-09-30T04:59:59.000Z",
      "remainingSeconds": 3196799
    },
    "screenIds": ["9a77...", "1b52..."],
    "mediaAssetId": "3d90...",
    "media": { "id": "3d90...", "type": "VIDEO", "downloadUrl": "http://...", "...": "..." },
    "createdBy": "6f1c...",
    "createdAt": "2026-08-24T15:05:00.000Z",
    "updatedAt": "2026-08-24T15:05:00.000Z",
    "deletedAt": null
  }
}
```

Errores tipicos: `404 ARCHIVO_NOT_FOUND` (mediaAssetId inexistente),
`404 PANTALLA_NOT_FOUND` (screenIds inexistentes), `400 VALIDATION_ERROR`
(vigencia invertida, sin pantallas, sin grupos de edad).

### `GET /api/v1/campaigns`

Filtros disponibles:

| Query           | Ejemplo                          | Efecto                                        |
| --------------- | -------------------------------- | --------------------------------------------- |
| `search`        | `search=regreso`                 | Nombre o descripcion                          |
| `status`        | `status=ACTIVE,PAUSED`           | Uno o varios estados                          |
| `screenId`      | `screenId=9a77...`               | Campanas asignadas a esa pantalla             |
| `venueId`       | `venueId=b2c1...`                | Campanas de las pantallas de ese centro       |
| `gender`        | `gender=FEMALE`                  | Genero objetivo exacto                        |
| `ageGroup`      | `ageGroup=YOUTH`                 | Incluye ese grupo                             |
| `available`     | `available=true`                 | Solo lo emitible en este momento              |
| `availableAt`   | `availableAt=2026-09-15T18:00:00Z` | Disponibilidad en un instante concreto      |
| `startsAfter`   | `startsAfter=2026-09-01T00:00:00Z` | Vigencia que arranca despues de esa fecha   |
| `endsBefore`    | `endsBefore=2026-10-01T00:00:00Z`  | Vigencia que termina antes de esa fecha     |
| `includeDeleted`| `includeDeleted=true`            | Incluye las eliminadas                        |
| `page`,`perPage`| `page=2&perPage=50`              | Paginacion                                    |

### `GET /api/v1/campaigns/{id}`

Detalle con el archivo embebido. `?includeDeleted=true` permite consultar una
campana eliminada.

### `PATCH /api/v1/campaigns/{id}`

Edicion parcial; se admite cualquier subconjunto de los campos del alta:

```json
{ "endsAt": "2026-10-15T04:59:59.000Z", "priority": 25, "screenIds": ["9a77..."] }
```

### `PATCH /api/v1/campaigns/{id}/status`

```json
{ "status": "PAUSED" }
```

### `DELETE /api/v1/campaigns/{id}`

Borrado logico (`204`): desaparece del panel y de las pantallas, pero conserva
el historico. Se revierte con:

### `POST /api/v1/campaigns/{id}/restore`

Devuelve la campana restaurada.

---

## 10. Disponibilidad y reproductor

Una campana esta **disponible** cuando se cumplen las tres condiciones:

1. no esta eliminada,
2. su estado es `SCHEDULED` o `ACTIVE`,
3. el instante consultado cae dentro de `[startsAt, endsAt]`.

`DRAFT`, `PAUSED` y `ARCHIVED` nunca se emiten.

### `GET /api/v1/campaigns/available` (usuario)

Vista del panel: "que se esta emitiendo ahora mismo". Acepta `at`, `screenId`,
`gender`, `ageGroup`.

```json
{
  "data": [ { "id": "c41f...", "availability": "AVAILABLE", "...": "..." } ],
  "meta": { "at": "2026-09-15T18:00:00.000Z", "total": 1 }
}
```

### `GET /api/v1/player/playlist` (pantalla)

Endpoint que consume la aplicacion Electron. Se autentica con `X-Device-Key`;
tambien acepta un token de usuario indicando `?screenId=...` para previsualizar.

| Query      | Descripcion                                                          |
| ---------- | -------------------------------------------------------------------- |
| `at`       | Instante a evaluar (por defecto, ahora). Util para probar programaciones |
| `gender`   | Audiencia detectada frente a la pantalla: devuelve lo dirigido a ese genero mas lo de `ALL` |
| `ageGroup` | Grupo de edad detectado                                              |
| `screenId` | Obligatorio solo si se consulta con token de usuario                 |

```bash
curl -H "X-Device-Key: $API_KEY" \
     -H 'If-None-Match: "1a2b3c4d"' \
     http://localhost:3000/api/v1/player/playlist
```

Respuesta `200`:

```json
{
  "data": {
    "screen": {
      "id": "9a77...", "name": "Pantalla entrada norte", "venueId": "b2c1...",
      "orientation": "PORTRAIT", "resolution": { "width": 1080, "height": 1920 }
    },
    "at": "2026-09-15T18:00:00.000Z",
    "generatedAt": "2026-09-15T18:00:00.100Z",
    "syncToken": "1a2b3c4d",
    "itemCount": 2,
    "totalDurationSeconds": 47,
    "items": [
      {
        "campaignId": "c41f...",
        "name": "Promocion regreso a clases",
        "description": "Video vertical 15s",
        "priority": 10,
        "durationSeconds": 32,
        "targeting": { "gender": "ALL", "ageGroups": ["KIDS", "YOUTH", "ADULTS", "SENIORS"] },
        "schedule": {
          "startsAt": "2026-09-01T05:00:00.000Z",
          "endsAt": "2026-09-30T04:59:59.000Z",
          "remainingSeconds": 1249199
        },
        "media": {
          "id": "3d90...", "type": "VIDEO", "mimeType": "video/mp4",
          "sizeBytes": 18344021, "checksumSha256": "9f2b...",
          "downloadUrl": "http://localhost:3000/api/v1/media/3d90.../content",
          "durationSeconds": 32
        }
      }
    ]
  }
}
```

- Los items vienen ordenados por `priority` descendente y luego por fecha de inicio.
- `syncToken` viaja tambien como `ETag`: si el reproductor lo reenvia en
  `If-None-Match` y nada cambio, recibe `304 Not Modified` sin cuerpo.
- Errores: `401 MISSING_DEVICE_KEY`, `401 INVALID_DEVICE_KEY`,
  `401 SCREEN_NOT_PLAYABLE` (pantalla en `MAINTENANCE` o `DISABLED`).

### `POST /api/v1/player/heartbeat` (pantalla)

Marca la pantalla como viva (`lastSeenAt`), visible desde el panel.

```json
{ "data": { "screenId": "9a77...", "lastSeenAt": "2026-09-15T18:01:00.000Z" } }
```

### Flujo sugerido del reproductor Electron

1. Guardar la `apiKey` de la pantalla en el equipo (se entrega al registrarla).
2. Cada N minutos: `GET /player/playlist` enviando `If-None-Match` con el
   ultimo `syncToken`. Si responde `304`, seguir reproduciendo lo cacheado.
3. Si cambio: descargar los `media.downloadUrl` que aun no esten en disco
   (nombre de archivo = `checksumSha256`, que identifica el contenido de forma
   unica) enviando `X-Device-Key`.
4. Borrar del cache los archivos cuyo checksum ya no aparece en la playlist.
5. Reproducir en bucle respetando `durationSeconds` y el orden recibido.
6. Enviar `POST /player/heartbeat` en cada ciclo para reportar disponibilidad.

Como la vigencia se evalua en el servidor, una campana que expira desaparece de
la siguiente playlist sin que el reproductor tenga que calcular fechas.

---

## 11. Mapa completo de endpoints

| Metodo   | Ruta                                | Auth        | Rol minimo |
| -------- | ----------------------------------- | ----------- | ---------- |
| `GET`    | `/api/health`                       | -           | -          |
| `POST`   | `/api/v1/auth/register`             | -           | -          |
| `POST`   | `/api/v1/auth/login`                | -           | -          |
| `POST`   | `/api/v1/auth/refresh`              | -           | -          |
| `POST`   | `/api/v1/auth/logout`               | opcional    | -          |
| `GET`    | `/api/v1/auth/me`                   | Bearer      | VIEWER     |
| `PATCH`  | `/api/v1/auth/me/password`          | Bearer      | VIEWER     |
| `GET`    | `/api/v1/users`                     | Bearer      | ADMIN      |
| `POST`   | `/api/v1/users`                     | Bearer      | ADMIN      |
| `GET`    | `/api/v1/users/{id}`                | Bearer      | ADMIN      |
| `PATCH`  | `/api/v1/users/{id}`                | Bearer      | ADMIN      |
| `PATCH`  | `/api/v1/users/{id}/password`       | Bearer      | ADMIN      |
| `DELETE` | `/api/v1/users/{id}`                | Bearer      | ADMIN      |
| `GET`    | `/api/v1/venues`                    | Bearer      | VIEWER     |
| `POST`   | `/api/v1/venues`                    | Bearer      | MANAGER    |
| `GET`    | `/api/v1/venues/{id}`               | Bearer      | VIEWER     |
| `PATCH`  | `/api/v1/venues/{id}`               | Bearer      | MANAGER    |
| `DELETE` | `/api/v1/venues/{id}`               | Bearer      | MANAGER    |
| `GET`    | `/api/v1/screens`                   | Bearer      | VIEWER     |
| `POST`   | `/api/v1/screens`                   | Bearer      | MANAGER    |
| `GET`    | `/api/v1/screens/{id}`              | Bearer      | VIEWER     |
| `PATCH`  | `/api/v1/screens/{id}`              | Bearer      | MANAGER    |
| `POST`   | `/api/v1/screens/{id}/api-key`      | Bearer      | MANAGER    |
| `DELETE` | `/api/v1/screens/{id}`              | Bearer      | MANAGER    |
| `POST`   | `/api/v1/media`                     | Bearer      | MANAGER    |
| `GET`    | `/api/v1/media/{id}/content`        | Bearer o Device | VIEWER |
| `DELETE` | `/api/v1/media/{id}`                | Bearer      | MANAGER    |
| `GET`    | `/api/v1/campaigns`                 | Bearer      | VIEWER     |
| `POST`   | `/api/v1/campaigns`                 | Bearer      | MANAGER    |
| `GET`    | `/api/v1/campaigns/available`       | Bearer      | VIEWER     |
| `GET`    | `/api/v1/campaigns/{id}`            | Bearer      | VIEWER     |
| `PATCH`  | `/api/v1/campaigns/{id}`            | Bearer      | MANAGER    |
| `PATCH`  | `/api/v1/campaigns/{id}/status`     | Bearer      | MANAGER    |
| `POST`   | `/api/v1/campaigns/{id}/restore`    | Bearer      | MANAGER    |
| `DELETE` | `/api/v1/campaigns/{id}`            | Bearer      | MANAGER    |
| `GET`    | `/api/v1/player/playlist`           | Device o Bearer | VIEWER |
| `POST`   | `/api/v1/player/heartbeat`          | Device      | -          |

---

## 12. Recorrido completo (curl)

```bash
BASE=http://localhost:3000/api/v1

# 1. Primer administrador (solo la primera vez)
TOKEN=$(curl -s -X POST $BASE/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@ecored.com","name":"Admin","password":"Admin12345"}' \
  | node -pe 'JSON.parse(require("fs").readFileSync(0)).data.tokens.accessToken')

# 2. Centro comercial y pantalla
VENUE=$(curl -s -X POST $BASE/venues -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"name":"Centro Mayor","city":"Bogota"}' \
  | node -pe 'JSON.parse(require("fs").readFileSync(0)).data.id')

curl -s -X POST $BASE/screens -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d "{\"venueId\":\"$VENUE\",\"name\":\"Entrada norte\"}"
# -> guarde screen.id y apiKey

# 3. Subir el video
curl -s -X POST $BASE/media -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: video/mp4' -H 'X-File-Name: promo.mp4' -H 'X-Duration-Seconds: 32' \
  --data-binary @promo.mp4
# -> guarde media.id

# 4. Crear la campana
curl -s -X POST $BASE/campaigns -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"name":"Promo","description":"Video vertical","mediaAssetId":"MEDIA_ID",
       "targetGender":"ALL","ageGroups":["ALL"],"screenIds":["SCREEN_ID"],
       "startsAt":"2026-09-01T05:00:00Z","endsAt":"2026-09-30T05:00:00Z",
       "status":"ACTIVE","displayDurationSeconds":15}'

# 5. Lo que ve la pantalla
curl -s -H "X-Device-Key: API_KEY" $BASE/player/playlist
```
