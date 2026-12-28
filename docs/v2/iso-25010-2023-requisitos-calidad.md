# Especificación de Requisitos de Calidad — ISO/IEC 25010:2023

**Proyecto:** Kawsapacha — Mi Huerto Vivo (Versión 2)  
**Estándar de referencia:** ISO/IEC 25010:2023 (*Systems and software engineering — SQuaRE — Product quality model*)  
**Responsable:** Leonardo Lugmaña (`kened-leonardo`), con validación técnica de Ronny Veloz (`Rodni15`) y Santiago Guamán (`TonyTiago`).

La edición **2023** del modelo de calidad del producto define **9 características** y **40 subcaracterísticas**. A continuación se revisan las 40 subcaracterísticas, se priorizan según la naturaleza educativa/comunitaria de Kawsapacha y la retroalimentación de la profesora, y se formalizan requisitos medibles.

---

## 1. Revisión completa de las 9 características y 40 subcaracterísticas

### 1.1 Adecuación funcional (*Functional Suitability* — 3 subcaracterísticas)

| # | Subcaracterística | Prioridad | Aplicación en Kawsapacha V2 |
| --- | --- | --- | --- |
| 1 | Completitud funcional | **Alta** | Cubre registro con 3 consentimientos, comunidades, foro moderado, ranking, bodega (5 categorías), mapa de huertos, 13 tipos de actividad (incl. `plant_bath` y poscosecha), horas trabajadas, retos y fuentes. |
| 2 | Corrección funcional | **Alta** | Validaciones en dominio/backend (`resource.ts`, `auth-rules.ts`, `activity-registration.service.ts`), cálculos exactos de `RewardLedger`, fases lunares y desempates de ranking. |
| 3 | Pertinencia funcional | **Media** | Flujos centrados en el aprendizaje comunitario y lineamientos MSP 2017 sin complejidad innecesaria (catálogo de consulta pública y gestión restringida a MSP; retiro lógico para preservar trazabilidad). |

### 1.2 Eficiencia de desempeño (*Performance Efficiency* — 3 subcaracterísticas)

| # | Subcaracterística | Prioridad | Aplicación en Kawsapacha V2 |
| --- | --- | --- | --- |
| 4 | Comportamiento temporal | **Media** | Consultas de mapa, ranking, foro y actividades paginadas/acotadas; carga diferida (`lazy`) de `AdminDashboard` y `Phaser`. |
| 5 | Utilización de recursos | **Baja** | Compresión de imágenes en cliente antes de subir; límites `multer` (3–5 MB) y límite JSON (1 MB). |
| 6 | Capacidad | **Media** | Índices SQLite en `garden_activities`, `reward_ledgers`, `real_gardens(province, kind)` y `community_resources(communityId, category)`; tope `limit` en `GET /api/gardens-map` (máx. 500). |

### 1.3 Compatibilidad (*Compatibility* — 2 subcaracterísticas)

| # | Subcaracterística | Prioridad | Aplicación en Kawsapacha V2 |
| --- | --- | --- | --- |
| 7 | Coexistencia | **Baja** | Despliegue aislado con contenedores Docker (`api` y `web`/Caddy) sin conflictos de puertos ni dependencias globales del sistema. |
| 8 | Interoperabilidad | **Media** | API REST JSON estándar con contratos documentados, exportación CSV UTF-8 de bitácora y GeoJSON provincial estándar. |

### 1.4 Capacidad de interacción (*Interaction Capability* — 8 subcaracterísticas) ★ *Priorizada en retroalimentación V1*

| # | Subcaracterística | Prioridad | Aplicación en Kawsapacha V2 |
| --- | --- | --- | --- |
| 9 | Reconocibilidad de la adecuación | **Media** | Pantalla de bienvenida y modo visitante permiten explorar el proyecto, el propósito educativo y las fuentes antes de registrarse. |
| 10 | Capacidad de aprendizaje | **Alta** | Navegación principal acotada (3 módulos públicos), guías visuales regionales, descripciones en tarjetas y calendario lunar explicativo. |
| 11 | **Facilidad de operación** | **Alta** | Formularios por pasos, selectores de las 24 provincias en mapa y ranking, filtros por categoría en bodega y bitácora. |
| 12 | **Protección contra errores de usuario** | **Alta** | Validación doble cliente/servidor con mensajes completos por campo, prevención de doble siembra/sobre-riego, confirmación accesible (`role="alertdialog"`) al eliminar recursos, bloqueo de registro sin los 3 consentimientos. |
| 13 | **Involucramiento del usuario** | **Alta** | Escenario 2D interactivo en Phaser 3 (4 regiones × 4 modalidades), Semillas de vida, niveles, 5 insignias, 3 misiones, 4 retos agroecológicos, horas trabajadas y ranking comunitario. |
| 14 | **Inclusividad** | **Alta** | Etiquetas ARIA (`aria-label`, `aria-describedby`, `role="alert"`), soporte de teclado (`Escape` en modales, activación con `Enter`/`Space` en mapa SVG), botones táctiles ≥44 px, alternativa tabular/select al mapa y lenguaje respetuoso intercultural (Kichwa/español). |
| 15 | Asistencia al usuario | **Media** | Textos de ayuda en campos (`hint`), modal de `Fuentes de información` y modales de lectura de términos, datos personales y reglas del foro. |
| 16 | Autodescriptividad | **Media** | Mensajes de estado explícitos diferenciando modo visitante local vs. sesión sincronizada en servidor y origen de evidencias. |

### 1.5 Fiabilidad (*Reliability* — 4 subcaracterísticas) ★ *Priorizada en retroalimentación V1*

| # | Subcaracterística | Prioridad | Aplicación en Kawsapacha V2 |
| --- | --- | --- | --- |
| 17 | **Ausencia de fallos** | **Alta** | Validación exhaustiva de entradas, manejo de JSON malformado (`INVALID_JSON`), limpieza de archivos temporales ante errores y suite automatizada de regresión (backend + unit + E2E). |
| 18 | **Disponibilidad** | **Alta** | `restart: unless-stopped` en Docker Compose, healthcheck `GET /api/health` que verifica SQLite y acceso R/W de `uploads`, botón «Reintentar» en vistas ante errores de red. |
| 19 | Tolerancia a fallos | **Media** | Modo visitante funcional en IndexedDB cuando no hay sesión; fallback de catálogo/estimación lunar local si el servidor no responde. |
| 20 | Capacidad de recuperación | **Alta** | Migraciones SQLite aditivas (no destructivas), volúmenes persistentes `sqlite_data` y `uploads_data`, anulación reversible de actividades con registro en `RewardLedger` y herramienta `verify-local-snapshot.cjs`. |

### 1.6 Seguridad (*Security* — 6 subcaracterísticas) ★ *Priorizada en retroalimentación V1*

| # | Subcaracterística | Prioridad | Aplicación en Kawsapacha V2 |
| --- | --- | --- | --- |
| 21 | **Confidencialidad** | **Alta** | `GET /api/communities/:id` oculta coordenadas exactas y correos a no miembros; `GET /api/gardens-map` redondea coordenadas sin PII; fotos de experiencias y evidencias de talentos se sirven solo por endpoints autenticados; `uploads` con `index: false` y `dotfiles: 'deny'`. |
| 22 | **Integridad** | **Alta** | Validación de magic bytes en todas las subidas, nombres UUID, idempotencia `clientActivityId`, sanitización XSS en foro, cabeceras `X-Content-Type-Options: nosniff` y `CSP: default-src 'none'` en `/uploads`, libro mayor inmutable `RewardLedger`. |
| 23 | No repudio | **Media** | `AuditLog` registra actor, acción, recurso, motivo y timestamp en moderación MSP, foro, saberes, talentos y gestión de usuarios. |
| 24 | Responsabilidad | **Alta** | Consentimientos legales guardan `timestamp` y `version` exacta por usuario; cada actividad conserva `actorUserId` y cada revisión MSP guarda `reviewedById`. |
| 25 | **Autenticidad** | **Alta** | Contraseñas con hash `bcryptjs`, sesiones JWT firmadas verificadas en servidor, RBAC global (`USUARIO`, `ADMIN_MSP`, `ADMIN_TECNICO`) y comunitario (`RESPONSABLE`, `PARTICIPANTE`), verificación de rol en `/api/auth/me` para paneles admin. |
| 26 | Resistencia | **Alta** | Limitador de tasa (`authRateLimiter`, HTTP `429`) en `/api/auth/login` y `/api/auth/register`, límite de payload JSON (`1mb`), CORS estricto en producción y Helmet (`frameguard: deny`). |

### 1.7 Mantenibilidad (*Maintainability* — 5 subcaracterísticas) ★ *Priorizada en retroalimentación V1*

| # | Subcaracterística | Prioridad | Aplicación en Kawsapacha V2 |
| --- | --- | --- | --- |
| 27 | **Modularidad** | **Alta** | Monolito modular backend con dominios TS y 0 dependencias circulares; frontend separado en `app/`, `features/` y `shared/` con 0 imports `feature → feature`. |
| 28 | Reusabilidad | **Media** | Componentes compartidos (`EcuadorGardensMap`, `SourcesModal`, `legal-documents.ts`) reutilizados en múltiples pantallas sin duplicar lógica ni violar fronteras. |
| 29 | **Fácil de analizar** | **Alta** | Contratos TypeScript explícitos, capas `domain`/`application`/`infrastructure`/`presentation`, documentación V2 y scripts `check-architecture.cjs`, `check-frontend-architecture.cjs` y `maintainability-report.cjs`. |
| 30 | **Fácil de modificar** | **Alta** | Inyección de dependencias en `*.module.ts` (p. ej. asesor lunar en `activity-registration.module.ts`), migraciones Prisma aditivas y reglas parametrizadas (`MissionDefinition`, `LEGAL_VERSIONS`). |
| 31 | **Capacidad para ser probado** | **Alta** | Casos de uso puros testeables con repositorios simulados, suites Node Test Runner, Playwright unit y E2E, más tests de contrato de rutas API. |

### 1.8 Flexibilidad (*Flexibility* — 4 subcaracterísticas) ★ *Priorizada en retroalimentación V1*

| # | Subcaracterística | Prioridad | Aplicación en Kawsapacha V2 |
| --- | --- | --- | --- |
| 32 | **Adaptabilidad** | **Alta** | Interfaz responsive comprobada en escritorio (1366/1440 px), tableta (768 px) y móvil (320/360/390 px), adaptable a 4 regiones de Ecuador y 2 zonas horarias (`America/Guayaquil`, `Pacific/Galapagos`). |
| 33 | **Escalabilidad** | **Alta** | Paginación/límites en foro, experiencias, directorio, auditoría y mapa (`limit ≤ 500`); índices SQLite en consultas frecuentes; arquitectura desacoplada lista para migrar ORM/BD si crece el volumen. |
| 34 | Capacidad de instalación | **Media** | Despliegue reproducible con `compose.yaml` y `deploy/*.Dockerfile`, configuración vía `.env` documentado. |
| 35 | Capacidad de reemplazo | **Baja** | Puertos (`ports/`) permiten sustituir almacenamiento o proveedor de persistencia sin reescribir reglas de dominio. |

### 1.9 Protección / Seguridad funcional (*Safety* — 5 subcaracterísticas, nueva en ISO/IEC 25010:2023)

| # | Subcaracterística | Prioridad | Aplicación en Kawsapacha V2 |
| --- | --- | --- | --- |
| 36 | Restricción operacional | **Media** | Límites numéricos realistas en horas trabajadas (`0.25–16 h`), área, cantidades de bodega y frecuencia de riego/abono/aporque. |
| 37 | Identificación de riesgos | **Media** | Campo de contraindicaciones en cada especie medicinal y detección de sobrecuidado (exceso de riego/abonado/aporque). |
| 38 | Fallo seguro | **Baja** | Si una planta es solo informativa o requiere bioseguridad (Galápagos), se bloquea su registro automático sin autorización. |
| 39 | Advertencia de peligro | **Alta** | Avisos explícitos en catálogo, señalética, fuentes y términos indicando que los saberes tradicionales **no sustituyen atención médica ni indican dosis**. |
| 40 | Integración segura | **Baja** | Separación estricta entre datos de prueba/visitante (IndexedDB) y registros persistentes autenticados (SQLite). |

---

## 2. Especificación de requisitos de calidad (RNF)

| ID | Característica / Subcaracterística | Requisito verificable | Criterio de aceptación / Métrica | Verificación |
| --- | --- | --- | --- | --- |
| **RNF-01** | Interacción · Protección contra errores | Todo rechazo de validación HTTP devuelve mensaje claro en español y detalle por campo (`error.details`). | 100 % de validaciones en `register`, `resource` y `activities` devuelven `400` con `error.message` y `error.details` legible. | `v2-features-and-quality.test.cjs`, `v2-iteration2.spec.ts` |
| **RNF-02** | Interacción · Inclusividad y operación | Modales legales/fuentes cerrables con `Escape`, controles táctiles ≥44 px, `role="alert"` y alternativa `<select>` a mapas SVG. | 0 modales sin `aria-modal` o cierre con `Escape`; 0 errores de teclado en mapa SVG y formularios. | `v2-iteration2.spec.ts`, `my-garden.spec.ts` |
| **RNF-03** | Fiabilidad · Disponibilidad | `GET /api/health` comprueba en tiempo real SQLite (`SELECT 1`) y acceso R/W a `uploadsRoot`. | Responde `200` con `db: "connected"` y `storage: "accessible"`, o `503` si falla alguno. | `v2-features-and-quality.test.cjs`, `AdminDashboard.tsx` |
| **RNF-04** | Fiabilidad · Ausencia de fallos | Un JSON malformado nunca produce `500` ni expone stack trace. | Solicitud con cuerpo JSON inválido devuelve `400 INVALID_JSON` con mensaje claro. | `v2-features-and-quality.test.cjs` |
| **RNF-05** | Fiabilidad · Ausencia de fallos | Subidas de archivo inválidas o rechazadas por lógica de negocio eliminan el archivo físico inmediatamente. | 0 archivos huérfanos en `uploads/activities` o `uploads/plants` tras fallo de validación o magic bytes. | `v2-features-and-quality.test.cjs`, `entity-photos.test.cjs` |
| **RNF-06** | Seguridad · Confidencialidad | `GET /api/communities/:id` oculta coordenadas exactas y correos electrónicos a usuarios que no pertenecen a la comunidad. | `latitude === null`, `longitude === null` y `user.email === undefined` para no miembros. | `v2-features-and-quality.test.cjs`, `community-application.test.cjs` |
| **RNF-07** | Seguridad · Confidencialidad | `GET /api/gardens-map` nunca expone PII y redondea coordenadas a 3 decimales (~110 m). | Campos `email` y `createdById` ausentes en respuesta pública. | `v2-features-and-quality.test.cjs` |
| **RNF-08** | Seguridad · Integridad | Todas las subidas validan magic bytes reales (JPG/PNG/WebP) y se almacenan con UUID; `/uploads` envía `nosniff` y `CSP: default-src 'none'`. | Archivo falso `.png` rechazado con `400 INVALID_FILE_TYPE`; archivo válido servido con `X-Content-Type-Options: nosniff`. | `v2-features-and-quality.test.cjs` |
| **RNF-09** | Seguridad · Resistencia | Los endpoints `/api/auth/login` y `/api/auth/register` aplican limitación de tasa por IP. | Superar el umbral devuelve `429 RATE_LIMITED` y cabecera `Retry-After`. | `v2-features-and-quality.test.cjs` |
| **RNF-10** | Seguridad · Responsabilidad | Los 3 consentimientos del registro quedan trazados con fecha UTC y versión. | Columnas `*AcceptedAt` y `*Version` no nulas en `users` para todo nuevo registro. | `v2-features-and-quality.test.cjs` |
| **RNF-11** | Mantenibilidad · Modularidad | Fronteras de Clean Architecture verificadas automáticamente. | `0` ciclos backend en `check-architecture.cjs` y `0` imports `feature → feature` en `check-frontend-architecture.cjs`. | Scripts estáticos CI |
| **RNF-12** | Mantenibilidad · Capacidad de prueba | Suites automatizadas en verde sobre contratos API, dominio, integración y UI. | 100 % de tests ejecutados aprobados sin regresiones en contratos V1. | `npm test`, `test:activities`, `test:unit`, Playwright |
| **RNF-13** | Flexibilidad · Adaptabilidad | Sin desbordamiento horizontal en móvil, tableta y escritorio. | `document.documentElement.scrollWidth <= window.innerWidth + 1` en 360 px, 768 px y 1366 px. | `v2-iteration2.spec.ts`, `my-garden.spec.ts` |
| **RNF-14** | Flexibilidad · Escalabilidad | Índices SQLite y límites máximos en consultas agregadas. | `GET /api/gardens-map` acotado (`limit ≤ 500`); índices activos en `real_gardens` y `community_resources`. | `schema.prisma`, `migration.sql` |
| **RNF-15** | Protección · Advertencia de peligro | Todo contenido medicinal/tradicional incluye advertencia de carácter educativo y no médico. | Presente en `LEGAL_DOCUMENTS.terms`, `RegionalCatalog` y `BotanicalSignage` (manteniendo la UI principal libre de avisos académicos invasivos). | `v2-quality-and-features.unit.spec.ts`, `v2-iteration2.spec.ts` |
| **RNF-16** | Seguridad · Confidencialidad en producción | En `NODE_ENV=production`, CORS restringe orígenes al `CORS_ORIGIN` configurado. | Bloqueo `403 CORS_FORBIDDEN` ante orígenes no autorizados. | `backend/src/app.ts`, `error.middleware.ts` |
| **RNF-17** | Seguridad / Fiabilidad · Sesión y RBAC | Los cambios de cuenta o cierres de sesión en otra pestaña sincronizan estado y JWT; la UI de comunidad/terreno/bodega opera *fail-closed* con los 2 roles (`RESPONSABLE`, `PARTICIPANTE`). | Cambio/cierre en pestaña 2 actualiza pestaña 1 sin recargar; `PARTICIPANTE` recibe `403` al intentar editar comunidad, terreno o bodega. | `v2-iteration2.spec.ts`, `v2-features-and-quality.test.cjs` |
