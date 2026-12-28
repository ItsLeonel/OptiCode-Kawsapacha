# Arquitectura y Diseño — Kawsapacha V2

**Responsables:** Ronny Veloz (`Rodni15`) · Dylan Maldonado (`DylanIMM`) · Leonel Morales (`ItsLeonel`)  
**Rama de entrega:** `main` · **Actualización:** 28/12/2026

## 1. Vista general — Monolito modular con Clean Architecture

El backend permanece como un **único servicio Express modular** (20 carpetas funcionales en `src/modules/`, **0 dependencias circulares**), y el frontend utiliza React 19 + Vite + Phaser 3 con fronteras estrictas (**0 imports `feature → feature`**, `shared/` aislado y Phaser desacoplado del cliente HTTP).

```mermaid
flowchart TB
  UI["Navegador (Escritorio / Laptop / Tableta / Celular)"] --> CADDY["Caddy (HTTPS / Proxy mismo origen)"]
  CADDY --> SPA["Frontend React 19 + TypeScript + Vite"]
  CADDY --> API["Backend Express 4 + TypeScript (/api)"]
  CADDY --> UPLOADS["/uploads (estático endurecido: nosniff, CSP none)"]

  SPA --> SHARED["shared/ (api, contracts, geo, legal, EcuadorGardensMap, SourcesModal)"]
  SPA --> APP["app/ (sesión, navegación, coordinación)"]
  SPA --> FEAT["features/ (auth, communities, real-gardens, catalog, my-garden, admin-portal, notifications)"]
  FEAT --> BRIDGE["Adapter + GardenSceneBridge"]
  BRIDGE --> PHASER["Phaser 3.90 (4 regiones x 4 modalidades x 5 cercas)"]

  API --> MW["Middlewares (JWT, RBAC, RateLimit 429, Multer + Magic Bytes, Error Handler)"]
  MW --> MODS["20 módulos en src/modules/"]
  MODS --> DB[("SQLite + Prisma 5.22 (31 modelos, 11 migraciones)")]
  MODS --> PRIV["private_media/ (fotos de experiencias y evidencias de talentos)"]
```

## 2. Módulos backend (20 carpetas funcionales)

| Área | Módulos |
| --- | --- |
| **Identidad y acceso** | `auth` (consentimientos legales V2 + rate limiting), `users` |
| **Comunidades y red social (incl. PR #83)** | `communities`, `forum`, `experiences`, `community-events`, `community-knowledge`, `community-feed`, `community-ranking`, `member-profiles` |
| **Huertos, cultivos y bodega** | `gardens` (incl. mapa de huertos aprobados), `plants`, `activities` (`plant_bath`, `hoursWorked`, `lunarPhase`), `harvest` (bodega 5 categorías) |
| **Apoyo agronómico** | `catalog` (consulta pública de especies activas; 30 fichas iniciales), `lunar-calendar` (recomendación `plant_bath` en menguante) |
| **Institucional y transversal** | `administration` (review de huertos y gestión de especies MSP), `rewards` (`stats` + `challenges`), `notifications`, `media` |

Reglas verificadas por `backend/scripts/check-architecture.cjs`:
- `domain/` y `application/` sin Express, Prisma, `fs`, `path`, `*.module.ts` ni acceso directo a otros módulos.
- Inyección de dependencias en `*.module.ts` (ej. `calculateDayLunarInfo` inyectado en `activity-registration.module.ts`).
- `presentation/` y `shared/middlewares/` sin importaciones directas de Prisma.

## 3. Cambios principales en el modelo de datos (DER resumido V2)

```mermaid
erDiagram
  USER ||--o{ COMMUNITY_MEMBER : pertenece
  USER ||--o{ GARDEN_ACTIVITY : realiza
  USER ||--o{ REWARD_LEDGER : acumula
  COMMUNITY ||--o{ REAL_GARDEN : posee
  COMMUNITY ||--o{ COMMUNITY_RESOURCE : almacena
  COMMUNITY ||--o{ FORUM_THREAD : modera
  COMMUNITY ||--o{ GARDEN_EXPERIENCE : publica
  COMMUNITY ||--o{ COMMUNITY_EVENT : organiza
  COMMUNITY ||--o{ COMMUNITY_KNOWLEDGE : comparte
  REAL_GARDEN ||--o{ CULTIVATED_PLANT : contiene
  REAL_GARDEN ||--o{ GARDEN_ACTIVITY : registra
  MEDICINAL_CATALOG ||--o{ CULTIVATED_PLANT : clasifica
  FORUM_THREAD ||--o{ FORUM_REPLY : tiene
  FORUM_THREAD ||--o{ FORUM_REPORT : recibe
  USER ||--o{ MEMBER_TALENT : solicita

  USER {
    string id PK
    string email UK
    string role
    datetime termsAcceptedAt
    string termsVersion
    datetime privacyAcceptedAt
    string privacyVersion
    datetime forumRulesAcceptedAt
    string forumRulesVersion
  }
  GARDEN_ACTIVITY {
    string id PK
    string type
    string performedDate
    float hoursWorked
    string lunarPhase
    string reviewStatus
  }
  COMMUNITY_RESOURCE {
    string id PK
    string category "TOOL|IMPLEMENT|SEED|FERTILIZER|SUPPLY"
    int quantity
    string status
  }
  REAL_GARDEN {
    string id PK
    string kind
    string province
    float latitude
    float longitude
    string reviewStatus
    string reviewedById
    string reviewReason
    datetime reviewedAt
  }
  MEDICINAL_CATALOG {
    string id PK
    string name
    string latinName
    string sourceLabel
    datetime managedAt
    datetime retiredAt
  }
```

**Migración aditiva V2:** `backend/prisma/migrations/20261220220000_v2_consents_hours_lunar_warehouse/migration.sql` (solo `ALTER TABLE ... ADD COLUMN` nullable y `CREATE INDEX IF NOT EXISTS`). No altera ni elimina registros previos.

**Migración de cierre:** `20261221190000_garden_review_and_catalog` agrega estado, revisor, motivo y fecha en `real_gardens`, y `managedAt`/`retiredAt` en `medicinal_catalog`, con índices; conserva los datos previos.

## 4. Contratos API nuevos y ampliados en V2

| Endpoint | Método | Auth | Descripción |
| --- | --- | --- | --- |
| `/api/auth/register` | `POST` | Pública (+ rate limit) | Ahora exige `termsAccepted`, `privacyAccepted`, `forumRulesAccepted` (`true`); guarda fecha UTC y versión. Devuelve `400 VALIDATION_ERROR` con `error.details`. |
| `/api/auth/login` | `POST` | Pública (+ rate limit) | Protegido contra fuerza bruta (`429 RATE_LIMITED` + `Retry-After`). |
| `/api/health` | `GET` | Pública | Reporta `db` (`connected`/`disconnected`), `storage` (`accessible`/`unavailable`), `uptimeSeconds` y `timestamp`. |
| `/api/gardens-map` | `GET` | Pública | Resumen sin PII únicamente de huertos aprobados por el MSP (`reviewStatus=APPROVED`; `province`, `kind`, `limit ≤ 500`), coordenadas redondeadas a 3 decimales, cercas y especies. Los pendientes/rechazados no se publican. |
| `/api/admin/msp/gardens` | `GET` | JWT + `ADMIN_MSP` | Bandeja paginada, búsqueda y filtro por estado de revisión. |
| `/api/admin/msp/gardens/:id/review` | `POST` | JWT + `ADMIN_MSP` | Decide `APPROVED` o `REJECTED`; motivo obligatorio para rechazo. Auditoría/notificación y conflicto `409` si decisión repetida o ficha desactualizada. |
| `/api/catalog`, `/api/catalog/:id` | `GET` | Pública | Catálogo activo para consulta y nuevas siembras. |
| `/api/admin/msp/catalog` | `POST` | JWT + `ADMIN_MSP` | Alta de ficha validada con fuente y región. |
| `/api/admin/msp/catalog/:id` | `PATCH`/`DELETE` | JWT + `ADMIN_MSP` | Edición o retiro lógico con auditoría; preserva historial. |
| `/api/communities/:id` | `GET` | JWT | Ahora aplica sanitización: oculta `latitude`, `longitude` y `user.email` a no miembros. |
| `/api/gardens/:gardenId/activities` | `POST` | JWT | Admite `type: 'plant_bath'`, `hoursWorked` (`0.25–16`), calcula y persiste `lunarPhase`, valida magic bytes y limpia disco ante error. |
| `/api/users/me/rewards` | `GET` | JWT | Conserva campos V1 y añade `stats` (`completedActivitiesTotal`, `totalHoursWorked`, `distinctActivityTypes`, `completedByType`) y `challenges`. |
| `/api/communities/:id/resources` | `POST`/`PATCH`/`DELETE` | JWT + `RESPONSABLE` | 5 categorías (`TOOL`, `IMPLEMENT`, `SEED`, `FERTILIZER`, `SUPPLY`), validación de dominio con `error.details`, `404` si no pertenece a la comunidad y `403` para `PARTICIPANTE` (solo lectura). |
| `/api/communities/:id/forum/*` | varios | JWT + membresía | Foro, respuestas, reportes, moderación y escalamiento MSP (`/api/admin/msp/forum-reports`). |
| `/api/communities/ranking` | `GET` | JWT | Ranking nacional/provincial (`total` o `normalized`) sobre comunidades `APPROVED`. |
| `/api/communities/:id/knowledge`, `/experiences`, `/events`, `/feed`, `/directory`, `/shared-gardens`, `/talents` | varios | JWT | Ecosistema comunitario completo integrado en PR #83. |

## 5. Controles de seguridad y fiabilidad incorporados en V2
- **Endurecimiento de `/uploads`:** `index: false`, `dotfiles: 'deny'`, `X-Content-Type-Options: nosniff`, `Content-Security-Policy: default-src 'none'`, `Cross-Origin-Resource-Policy: cross-origin`.
- **Subidas seguras:** nombres `crypto.randomUUID()`, verificación real de *magic bytes* (PNG/JPEG/WebP) en disco (`verifyDiskImageMagicBytes`) y borrado inmediato de archivos huérfanos si falla validación o persistencia.
- **CORS y Helmet:** en `NODE_ENV=production` solo se permite `env.corsOrigin` (salvo `ALLOW_LAN_CORS=true`); Helmet activa `frameguard: deny` y `referrerPolicy: strict-origin-when-cross-origin`.
- **Manejo centralizado de errores:** `INVALID_JSON` (`400`), `CORS_FORBIDDEN` (`403`), `RATE_LIMITED` (`429`), errores Multer y mensajes completos en español sin exponer stack traces.
- **Sesión multipestaña sincronizada:** `subscribeSessionChange` en `frontend/src/shared/api/transport.ts`, `App.tsx` y `AdminPortalRoot.tsx` escucha cambios de `localStorage` (`kawsapacha_token` / `kawsapacha_user`) en otras pestañas del mismo navegador, limpiando el estado previo o revalidando `/api/auth/me` para impedir mezclar el usuario visible con otro JWT.
- **RBAC comunitario unificado (2 roles) y *fail-closed*:** solo existen **`RESPONSABLE`** y **`PARTICIPANTE`** en todo el sistema (`CUIDADOR` eliminado). `RESPONSABLE` gestiona comunidad, terreno, integrantes, archivo de plantas y bodega (`POST`/`PATCH`/`DELETE`); `PARTICIPANTE` tiene acceso de solo lectura en bodega/comunidad/terreno y puede sembrar, cuidar, registrar actividades y cosechar. En frontend, `RealGardenPage`, `CommunityWarehouse` y `plant-actions` restringen edición por defecto mientras se resuelve el rol.
- **Catálogo completo al registrar y UX limpia:** `PlantRegistrationModal` muestra las especies activas (30 fichas iniciales; priorizando primero las de la región del huerto). La interfaz oculta textos internos/académicos y códigos de versión para el usuario final, manteniendo trazabilidad de versiones en SQLite.
- **Flujo «Crear mi comunidad propia»:** `setup-actions.ts` solo usa `PUT` cuando el formulario entrega un `id` explícito; al crear desde un `PARTICIPANTE`, envía `POST`, reinicia el conteo a `1 persona (Responsable)` y carga la nueva comunidad limpia sin arrastrar datos previos.

## 6. Perfil de publicación en Railway
El diseño Caddy/Compose sigue disponible para despliegue reproducible. El servicio publicado en [Railway](https://harmonious-trust-production-c46a5bad.up.railway.app/) usa un contenedor React + Express de mismo origen, HTTPS terminado por el proveedor y volumen persistente `/data` para SQLite y archivos. Véase [PR #87](https://github.com/ItsLeonel/OptiCode-Kawsapacha/pull/87) y [configuración](../../deploy/railway/README.md). El 28/12/2026 se confirmó la bienvenida y el estado de [salud API](https://harmonious-trust-production-c46a5bad.up.railway.app/api/health).
