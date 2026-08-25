# Advertising Backend

Backend de publicidad para pantallas verticales instaladas en centros
comerciales. Administra usuarios, pantallas, archivos (imagenes **y** videos) y
campanas con vigencia; la aplicacion Electron de cada pantalla consulta que debe
reproducir y descarga el contenido.

- **Stack**: Next.js 16 (Route Handlers), TypeScript, PostgreSQL 16, JWT (jose), bcrypt, Zod.
- **Arquitectura**: hexagonal (puertos y adaptadores) con contextos delimitados.
- **Documentacion de la API**: [`docs/API.md`](docs/API.md).

## Puesta en marcha

```bash
cp .env.example .env      # ajuste DATABASE_URL y JWT_SECRET
npm install
npm run db:migrate        # crea el esquema
npm run db:seed           # crea el primer administrador
npm run dev               # http://localhost:3000
```

| Script              | Que hace                                    |
| ------------------- | ------------------------------------------- |
| `npm run dev`       | Servidor de desarrollo                       |
| `npm run build`     | Build de produccion (salida `standalone`)    |
| `npm start`         | Servidor de produccion                       |
| `npm run typecheck` | `tsc --noEmit`                               |
| `npm run lint`      | ESLint                                       |
| `npm run db:migrate`| Aplica `database/migrations/*.sql`           |
| `npm run db:seed`   | Crea el ADMIN de `BOOTSTRAP_ADMIN_*`         |
| `npm run db:setup`  | Migraciones + seed                           |

Con Docker: `docker compose up -d --build` y despues
`docker compose exec backend node scripts/migrate.mjs`.

## Arquitectura

La regla que sostiene todo: **las dependencias apuntan hacia adentro**. El
dominio no importa nada de infraestructura; los casos de uso solo conocen
interfaces (puertos); los adaptadores concretos se enchufan en un unico lugar.

```
                    HTTP (app/api/**/route.ts)
                              |
                     Controladores (adaptador de entrada)
                              |
                       Casos de uso (aplicacion)
                              |
                    Dominio (entidades, VOs, puertos)
                              ^
                              |
   Adaptadores de salida: PostgreSQL, bcrypt, JWT, disco
```

```
src/
  shared/                       Kernel compartido
    domain/                     Errores, Clock, IdGenerator, paginacion, VOs base
    infrastructure/             Config, pool de PostgreSQL, helpers HTTP, DI
  contexts/
    iam/                        Identidad: usuarios, sesiones, JWT
      domain/                   User, Email, UserRole, RefreshToken + puertos
      application/              LoginUser, RefreshSession, CreateUser, ...
      infrastructure/           PostgresUserRepository, BcryptPasswordHasher,
                                JwtAccessTokenService, controladores HTTP
    devices/                    Centros comerciales y pantallas
      domain/                   Venue, Screen, Resolution + puertos
      application/              CRUD, AuthenticateScreen, heartbeat
      infrastructure/           Repositorios Postgres, controladores
    advertising/                Publicidad
      domain/                   Campaign, MediaAsset, TargetAudience, CampaignStatus
      application/              CRUD de campanas, subida de archivos, playlist
      infrastructure/           Repositorios Postgres, FilesystemMediaStorage,
                                controladores
app/api/v1/**/route.ts          Rutas: delgadas, solo delegan al controlador
database/migrations/            Esquema SQL versionado
scripts/                        Migraciones y seed
```

### Por que asi

- **El dominio es testeable sin base de datos**: `Campaign.availabilityAt(now)`
  es la unica definicion de "disponible" y no sabe que existe SQL.
- **Cambiar de infraestructura no toca reglas**: pasar el almacenamiento de
  disco a S3 es escribir otro `MediaStorage`; el resto no se entera.
- **Un solo lugar de cableado**: `src/shared/infrastructure/di/container.ts`.
- **Los identificadores son tipos**: `ScreenId` no se puede pasar donde se
  espera `CampaignId`.

### Como agregar una funcionalidad

1. Modele la regla en `domain/` (entidad o value object) y, si necesita salir al
   exterior, declare un puerto en `domain/ports/`.
2. Escriba el caso de uso en `application/` recibiendo los puertos por constructor.
3. Implemente el adaptador en `infrastructure/` (repositorio, servicio externo).
4. Registrelo en el contenedor y expongalo con un controlador + `route.ts`.

## Seguridad

- Contrasenas con bcrypt (coste 12); politica de 8+ caracteres con letras y numeros.
- Access token JWT HS256 de 15 minutos; el usuario se revalida contra la base en
  cada peticion, de modo que suspender o eliminar una cuenta corta el acceso al instante.
- Refresh tokens opacos de 30 dias, guardados como hash SHA-256 y rotados en cada uso.
- Las pantallas usan su propia llave (`X-Device-Key`), tambien guardada como hash
  y revocable con una rotacion.
- Borrado logico en usuarios, centros, pantallas y campanas: nada se pierde.
