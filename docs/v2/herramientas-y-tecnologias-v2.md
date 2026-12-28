# Herramientas y Tecnologías — Kawsapacha V2

**Responsables:** Ronny Veloz (`Rodni15`) · Santiago Guamán (`TonyTiago`)  
**Verificado contra:** `backend/package.json`, `frontend/package.json`, `compose.yaml` y `.github/workflows/`.

## 1. Frontend (`frontend/`)

| Herramienta / Librería | Versión | Uso en Kawsapacha |
| --- | --- | --- |
| React / React DOM | `^19.1.0` | Interfaz de usuario modular SPA |
| TypeScript | `~5.9.2` | Tipado estricto y contratos de dominio/API |
| Vite | `^7.0.0` | Servidor de desarrollo, proxy `/api` + `/uploads` y build de producción |
| Phaser | `3.90.0` | Motor gráfico 2D de *Mi Jardín Vivo* (4 regiones × 4 modalidades × 5 cercas) |
| Leaflet / React Leaflet | `^1.9.4` / `^5.0.0` | Selección geográfica precisa de huertos |
| GeoJSON + DPA 2026 | Estático local | Mapa interactivo de 24 provincias (`EcuadorMap`, `EcuadorGardensMap`) |

## 2. Backend (`backend/`)

| Herramienta / Librería | Versión | Uso en Kawsapacha |
| --- | --- | --- |
| Node.js | 20.19+ / 22.12+ (verificado en v26.14.0) | Runtime del servidor y Node Test Runner |
| Express | `^4.21.0` | API REST modular |
| TypeScript | `~5.6.0` | Tipado y compilación a `dist/` |
| Prisma ORM / Prisma Client | `^5.22.0` | Modelado, migraciones aditivas y acceso a SQLite |
| SQLite | Archivo local / volumen Docker | Base de datos relacional (28 modelos, 10 migraciones) |
| `bcryptjs` | `^2.4.3` | Hashing seguro de contraseñas |
| `jsonwebtoken` | `^9.0.2` | Autenticación JWT y autorización por rol |
| `multer` | `^2.5.0` | Carga de imágenes con límites y validación de *magic bytes* |
| `helmet` | `^8.0.0` | Cabeceras HTTP de seguridad |
| `cors` | `^2.8.5` | Control de orígenes (estricto en producción) |
| `dotenv` | `^16.4.5` | Configuración mediante variables de entorno |
| `ts-node-dev` | `^2.0.0` | Ejecución en desarrollo con recarga automática |

## 3. Calidad, Pruebas y CI/CD

| Herramienta | Ubicación / Uso |
| --- | --- |
| Node.js Test Runner (`node --test`) | Suites unitarias, de contrato API e integración SQLite del backend |
| `ts-node` (`tests/run-all-tests.ts`) | Suite integral del ciclo agrícola, lunar, recompensas y RBAC MSP |
| Playwright (`@playwright/test ^1.64.1`) | Pruebas unitarias de frontend (`test:unit`) y E2E en navegador real (`my-garden`, `v2-iteration2`, `passport-ui`, `plant-editor-ui`, `garden-poc`, `regional-photos`) |
| `tools/check-frontend-architecture.cjs` | Verifica aislamiento `shared`, `features` y `phaser-poc` (`0` imports `feature → feature`) |
| `backend/scripts/check-architecture.cjs` | Verifica pureza de `domain`/`application`/`presentation` y `0` ciclos entre módulos |
| `tools/check-legacy-facades.cjs` | Monitorea consumidores de fachadas heredadas |
| `tools/verify-local-snapshot.cjs` | Auditoría de solo lectura de integridad SQLite, claves foráneas y referencias `/uploads` |
| GitHub Actions (`.github/workflows/`) | 5 workflows (`catalogo-backend-ci`, `frontend-ci`, `refactor-e2e-critical`, `docker-build-check`, `railway-smoke`) |

## 4. Despliegue e Infraestructura

| Tecnología | Propósito |
| --- | --- |
| Docker & Docker Compose v2 | Empaquetado reproducible de `api` y `web` (`compose.yaml`, `deploy/*.Dockerfile`) |
| Caddy | Proxy inverso en el mismo origen, servicio estático de la SPA y HTTPS automático |
| Volúmenes persistentes (`sqlite_data`, `uploads_data`, `caddy_data`, `caddy_config`) | Conservación de datos, fotografías y certificados TLS entre reinicios |
| Git / GitHub | Control de versiones, ramas por iteración (`feature/v2-iteracion-2`) y revisiones por PR |

## 5. Diseño y Documentación
- **Figma** (prototipos y guía visual — Dylan Maldonado).
- **Markdown + Mermaid** (diagramas de arquitectura y DER actualizados — `docs/v2/`).
- **ISO/IEC 25010:2023** y **Lineamientos MSP Ecuador (2017)** como marcos normativos y de dominio.

**Publicación:** [Railway](https://harmonious-trust-production-c46a5bad.up.railway.app/) con contenedor único, HTTPS y volumen persistente; perfil `deploy/railway/`, `railway.json`; el [PR #87](https://github.com/ItsLeonel/OptiCode-Kawsapacha/pull/87) registra la publicación y prueba de persistencia.
