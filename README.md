# 🌱 Kawsapacha — Mi Huerto Vivo (Versión 2)

Aplicación web educativa y gamificada para acompañar la creación, cuidado y documentación de **huertos medicinales comunitarios en Ecuador**, desarrollada por **OptiCode** (ISWD652 Calidad de Software — Escuela Politécnica Nacional).

> **Aviso académico:** Kawsapacha es un proyecto académico, no una plataforma oficial del Ministerio de Salud Pública del Ecuador. La información medicinal, ancestral y lunar tiene fines educativos y no sustituye atención médica profesional.

---

## Evaluación de la Versión 2

| Recurso | Acceso |
| --- | --- |
| Producto desplegado (HTTPS) | [Abrir Kawsapacha V2](https://harmonious-trust-production-c46a5bad.up.railway.app/) |
| Estado de la API | [Verificar /api/health](https://harmonious-trust-production-c46a5bad.up.railway.app/api/health) |
| Guía para el grupo evaluador | [Entrega y recorrido de evaluación](docs/v2/guia-evaluacion-v2.md) |
| Informe académico | [Proyecto-Version2-OptiCode.docx](docs/informe/Proyecto-Version2-OptiCode.docx) |
| Documentación funcional y de calidad | [Índice V2](docs/v2/README.md) |
| Código V2 de entrega | [codigo-v2/](codigo-v2/README.md) (copia congelada); el código activo está en la raíz de `main`. |
| Credenciales de instalación local | [Guía de cuentas y BD](docs/CREDENCIALES-Y-ACTUALIZACION-BD.md). Las cuentas administrativas del despliegue se coordinan en privado. |

**Disponibilidad comprobada el 28/12/2026:** bienvenida accesible por HTTPS y API con `status=ok`, `db=connected`, `storage=accessible`. El [PR #87](https://github.com/ItsLeonel/OptiCode-Kawsapacha/pull/87) documenta la publicación inicial en Railway. No implica que se hayan aprobado todas las pruebas manuales en dispositivos físicos.

---

## 📁 Estructura del repositorio

```text
OptiCode-Kawsapacha/
├── backend/                  # API REST Express + TypeScript + Prisma + SQLite (dominios TypeScript)
│   ├── prisma/               # schema.prisma, 11 migraciones, seed.ts (30 especies + 7 retos)
│   ├── src/
│   │   ├── app.ts            # Express, Helmet, CORS, /uploads endurecido y /api/health
│   │   ├── app/router.ts     # Composición HTTP de módulos
│   │   ├── modules/          # auth, communities, gardens, plants, activities, harvest, forum, ranking...
│   │   └── shared/           # Middlewares (JWT, RBAC, rate limit, magic bytes, error handler)
│   └── tests/                # Pruebas unitarias, de contrato API e integración SQLite
├── frontend/                 # SPA React 19 + TypeScript + Vite 7 + Phaser 3.90 + Leaflet
│   ├── src/
│   │   ├── app/              # Navegación, sesión y coordinación
│   │   ├── features/         # Funcionalidades aisladas (0 imports feature -> feature)
│   │   └── shared/           # API client, contratos, geo, textos legales, SourcesModal, EcuadorGardensMap
│   └── tests/                # Pruebas unitarias (Playwright) y E2E
├── codigo-v2/                # Copia congelada de la publicación V2 (5b738ba)
├── deploy/                   # Dockerfiles (API + Caddy) y .env.compose.example
├── tools/                    # Validadores estáticos de arquitectura, fachadas y snapshot SQLite
├── docs/                     # Documentación Versión 1 (preservada intacta)
│   └── v2/                   # Documentación completa Versión 2 (ISO/IEC 25010:2023, HUs, DER, QA, despliegue)
├── .github/workflows/        # CI: backend, frontend, regresión crítica E2E y Docker
└── compose.yaml              # Despliegue reproducible con Caddy + HTTPS + volúmenes persistentes
```

## ✨ Novedades principales de la Versión 2
- **Ecosistema comunitario completo (PR #83):** foro con moderación y escalamiento MSP, ranking nacional/provincial, saberes ancestrales y recursos educativos MSP, experiencias con fotos privadas, eventos locales/MSP, perfiles y talentos certificados, directorio, huertos compartidos y muro.
- **Consentimientos obligatorios al registrarse:** términos y condiciones, política de uso de datos personales y reglas del foro con modales de lectura, validación cliente/servidor y trazabilidad (`*AcceptedAt`, `*Version`) en SQLite.
- **Actividad «Baño de las plantas» (`plant_bath`):** integrada en Bitácora, calendario lunar (`Wañuk Killa`), recompensas (+8 Semillas) y auditoría/reversión MSP no bloqueante.
- **Trazabilidad lunar y ancestral:** registro de `lunarPhase` orientativa y campo opcional `ancestralPractice`.
- **Gamificación ampliada:** horas trabajadas (`hoursWorked`, `0.25–16 h`), conteo/desglose de actividades completadas y 4 retos agroecológicos basados en `MissionDefinition`.
- **Bodega comunitaria completa:** 5 categorías (`TOOL`, `IMPLEMENT`, `SEED`, `FERTILIZER`, `SUPPLY`), validación con mensajes por campo, roles comunitarios unificados (`RESPONSABLE` y `PARTICIPANTE`) y confirmación accesible (`role="alertdialog"`).
- **Mapa del Ecuador con huertos aprobados:** `GET /api/gardens-map` publica solo huertos con `reviewStatus=APPROVED` (coordenadas aproximadas sin PII); filtros por región, provincia y modalidad.
- **Revisión independiente de huertos por el MSP:** `ADMIN_MSP` puede aprobar/rechazar (motivo obligatorio al rechazar), con auditoría y notificación al responsable.
- **Administración de especies medicinales:** `ADMIN_MSP` puede crear, editar y retirar fichas con validación de fuente, región y nombre científico; la baja lógica protege las siembras históricas. [PR #86](https://github.com/ItsLeonel/OptiCode-Kawsapacha/pull/86).
- **Fuentes de información consolidadas:** `SourcesModal` accesible desde bienvenida y comunidad.
- **Calidad ISO/IEC 25010:2023:** revisión de las 9 características y 40 subcaracterísticas, rate limiting (`429`), *magic bytes* + UUID en subidas, limpieza de huérfanos, cabeceras `nosniff`/`CSP: none` en `/uploads`, privacidad en `GET /api/communities/:id`, CORS estricto en producción y `/api/health` con monitoreo real de BD y almacenamiento.

---

## 🛠️ Guía rápida para desarrolladores

### Requisitos
- **Node.js** 20.19+ o 22.12+ (compatible con v24/v26) y `npm`.
- **Docker Engine + Compose v2** (opcional, para despliegue reproducible).
- En Windows PowerShell, si la política de ejecución bloquea `npm`, usa `npm.cmd` / `npx.cmd`.

### 1. Configurar y levantar el Backend (`http://localhost:3000`)

```bash
cd backend
npm ci
cp .env.example .env   # PowerShell: Copy-Item .env.example .env
# Edita backend/.env y asigna un JWT_SECRET aleatorio y único

npx prisma generate
npx prisma migrate deploy
npm run prisma:seed    # Sincroniza datos iniciales; cuentas demo solo fuera de producción
npm run dev
```

Verificar salud del servidor: `GET http://localhost:3000/api/health` (devuelve `status: "ok"`, `db: "connected"` y `storage: "accessible"`).

### 2. Configurar y levantar el Frontend (`http://localhost:5173`)

```bash
cd frontend
npm ci
npm run dev
```

Vite redirige automáticamente `/api` y `/uploads` al backend (`http://localhost:3000`, configurable con `KAWSAPACHA_API_TARGET`).

### 3. Comandos de calidad, arquitectura y pruebas

**Desde la raíz del repositorio:**
```bash
node tools/check-frontend-architecture.cjs   # Reglas de capas frontend (0 imports feature -> feature)
node tools/check-legacy-facades.cjs          # Consumidores de fachadas heredadas
node backend/scripts/check-architecture.cjs  # Reglas Clean Architecture backend (0 ciclos)
node tools/verify-local-snapshot.cjs --db backend/prisma/kawsapacha.db --uploads backend/uploads
```

**Backend (`cd backend`):**
```bash
npm run typecheck         # Verificación de tipos TypeScript
npm run build             # Compila a dist/
npm test                  # Build + tests unitarios, contratos API, integración V2 y PR #83
npm run test:activities   # Suite integral: catálogo, lunar, recompensas, Bitácora y RBAC MSP
```

**Frontend (`cd frontend`):**
```bash
npm run typecheck         # Verificación de tipos TypeScript
npm run build             # Build de producción en dist/
npm run test:unit         # Pruebas unitarias (Playwright)
npm run test:garden-poc   # Suite E2E del jardín interactivo Phaser
npm run test:regional-photos # Suite E2E de fotos reales y API
```

### 4. Despliegue reproducible con Docker + Caddy (HTTPS)

```bash
cp deploy/.env.compose.example .env
# Configurar SITE_ADDRESS, PUBLIC_ORIGIN, JWT_SECRET y NODE_ENV=production
docker compose config -q
docker compose up --build -d
curl --fail http://localhost/api/health
```

Más detalles y checklist multidispositivo en [docs/v2/guia-despliegue-v2.md](docs/v2/guia-despliegue-v2.md).

---

## 📚 Documentación

- **Versión 2 (Iteración 2):** [docs/v2/README.md](docs/v2/README.md)
  - [Plan de iteración 2](docs/v2/plan-iteracion-2.md)
  - [Requisitos de calidad ISO/IEC 25010:2023 (9 características / 40 subcaracterísticas)](docs/v2/iso-25010-2023-requisitos-calidad.md)
  - [Historias de usuario V2](docs/v2/historias-usuario-v2.md)
  - [Arquitectura y diseño V2](docs/v2/arquitectura-y-diseno-v2.md)
  - [Herramientas y tecnologías V2](docs/v2/herramientas-y-tecnologias-v2.md)
  - [Casos de prueba y resultados V2](docs/v2/casos-prueba-y-resultados-v2.md)
  - [Guía de despliegue V2](docs/v2/guia-despliegue-v2.md)
- **Guías de subproyectos:** [backend/README.md](backend/README.md) · [frontend/README.md](frontend/README.md)
- **Versión 1 (preservada):** [docs/README.md](docs/README.md)

## 👨‍💻 Equipo OptiCode (EPN)
- **Leonel Morales (`ItsLeonel`):** PM y desarrollo frontend.
- **Ronny Veloz (`Rodni15`):** Backend, base de datos y arquitectura.
- **Dylan Maldonado (`DylanIMM`):** Diseño UI/UX.
- **Leonardo Lugmaña (`kened-leonardo`):** Análisis de requisitos, ISO/IEC 25010 y documentación.
- **Santiago Guamán (`TonyTiago`):** Aseguramiento de calidad (QA) y despliegue.
