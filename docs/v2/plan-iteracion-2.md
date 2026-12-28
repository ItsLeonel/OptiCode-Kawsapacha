# Plan de Iteración 2 — Kawsapacha V2

**Fecha:** 20/12/2026  
**Equipo:** OptiCode (EPN · ISWD652 Calidad de Software · 2026B)  
**Rama inicial:** `feature/v2-iteracion-2` · **Entrega:** `main` (actualización 28/12/2026)

## 1. Objetivo de la segunda iteración
Incorporar la funcionalidad pendiente y las recomendaciones recibidas tras la demostración de la Versión 1, e integrar explícitamente los requisitos no funcionales priorizados según la norma **ISO/IEC 25010:2023**, manteniendo la estabilidad del ecosistema existente y las pruebas automatizadas.

## 2. Asignación estricta por roles

| Integrante | Usuario GitHub | Rol | Responsabilidades en Iteración 2 |
| --- | --- | --- | --- |
| **Leonel Morales** | `ItsLeonel` | PM y Frontend | Dirección del alcance V2, integración PR #83 (foro/ranking/saberes/experiencias/eventos/talentos), `AuthForm` consentimientos legales, `SourcesModal`, `EcuadorGardensMap`, `ActivityModal`/`GardenHistory`/`RewardsDashboard`, `CommunityWarehouse` y `RankingSection`. |
| **Ronny Veloz** | `Rodni15` | Backend, Arquitectura y BD | Migración Prisma aditiva V2, consentimientos en `auth`, `plant_bath` + `hoursWorked` + `lunarPhase`, `challenges`/`stats` en `rewards`, validación/categorías en `harvest/resource`, `GET /api/gardens-map`, endurecimiento de seguridad/fiabilidad (`rate-limit`, `magic bytes`, `/uploads`, privacidad en `communities/:id`, `/api/health`) y arquitectura modular. |
| **Dylan Maldonado** | `DylanIMM` | UI/UX | Coherencia visual de los nuevos modales (`SourcesModal`, lectura legal), mapa nacional de huertos, indicadores de gamificación/retos, usabilidad responsive y revisión de inclusividad/accesibilidad. |
| **Leonardo Lugmaña** | `kened-leonardo` | Analista y Documentación | Revisión de las 9 características y 40 subcaracterísticas ISO/IEC 25010:2023, actualización de historias de usuario V2, matriz de trazabilidad contra retroalimentación V1 y consolidación de `docs/v2/` y `README.md`. |
| **Santiago Guamán** | `TonyTiago` | QA y Despliegue | Ampliación y reejecución total de casos de prueba funcionales y de calidad (backend, unitarias frontend, Playwright E2E), verificación de `verify-local-snapshot.cjs`, preparación Docker + Caddy + HTTPS y checklist multidispositivo. |

## 3. Alcance integrado en V2
1. **Ecosistema comunitario (integrado vía PR #83):**
   - Foro comunitario con moderación y escalamiento a `ADMIN_MSP`.
   - Ranking nacional y provincial de comunidades aprobadas.
   - Saberes ancestrales y lectura de recursos educativos MSP.
   - Experiencias con fotografías privadas, eventos locales/MSP, perfiles/talentos certificados con evidencia privada, directorio, huertos compartidos y muro de novedades.
2. **Completamiento funcional V2 (Iteración 2):**
   - **Consentimientos obligatorios al registrarse:** términos y condiciones, uso de datos personales y reglas de participación en el foro (versionados y persistidos en SQLite).
   - **Actividad «Baño de las plantas» (`plant_bath`):** integrada en Bitácora, calendario lunar, recompensas (+8 Semillas) y flujo MSP no bloqueante (auditoría e invalidación con reversión).
   - **Trazabilidad lunar y ancestral:** fase lunar orientativa registrada junto a cada actividad y campo de saber ancestral aplicado.
   - **Gamificación ampliada:** horas trabajadas (`hoursWorked`), total de actividades completadas y desglose por tipo, y 4 retos agroecológicos basados en `MissionDefinition`.
   - **Bodega comunitaria completa:** 5 categorías (`TOOL`, `IMPLEMENT`, `SEED`, `FERTILIZER`, `SUPPLY`), validación de dominio con errores por campo, roles comunitarios unificados (`RESPONSABLE` y `PARTICIPANTE`) y diálogo accesible de eliminación.
   - **Mapa del Ecuador con huertos registrados:** `GET /api/gardens-map` (coordenadas aproximadas, sin datos personales) + componente interactivo accesible con filtros por región, provincia y modalidad.
   - **Fuentes de información consolidadas:** `SourcesModal.tsx` accesible desde bienvenida y comunidad.
   - **Selector provincial en ranking:** `<select>` con las 24 provincias de Ecuador.
   - **Revisión MSP de huertos:** aprobación/rechazo individual, motivo obligatorio al rechazar, filtro por estado, auditoría y notificación; solo aprobados se publican en el mapa.
   - **CRUD administrativo de especies:** alta, edición y retiro lógico restringidos a `ADMIN_MSP`, con validación de fuentes y nombres científicos.
   - **Corrección de validaciones y gamificación:** horas, fechas, poscosecha y progreso del visitante.
3. **Requisitos no funcionales ISO/IEC 25010:2023:**
   - Seguridad: rate limiting en autenticación, magic bytes + UUID en subidas, limpieza de archivos huérfanos, cabeceras de endurecimiento en `/uploads`, CORS estricto en producción y sanitización de correos/coordenadas para no miembros en `GET /api/communities/:id`.
   - Fiabilidad: `/api/health` con estado real de BD y almacenamiento, manejo de JSON malformado (`INVALID_JSON`) y errores CORS (`CORS_FORBIDDEN`).
   - Capacidad de interacción: mensajes de error completos por campo, `role="alert"`/`role="alertdialog"`, cierre con `Escape`, controles táctiles ≥44 px.
   - Flexibilidad: índices SQLite, límites de consulta y diseño responsive validado.
   - Mantenibilidad: conservación estricta de fronteras Clean Architecture y pruebas automatizadas ampliadas.

## 4. Cierre del alcance y decisiones de producto
- Los dos requisitos inicialmente excluidos (revisión individual de huertos y gestión administrativa del catálogo) se incorporaron mediante el [PR #86](https://github.com/ItsLeonel/OptiCode-Kawsapacha/pull/86), integrado en `main`.
- Se mantiene independiente la auditoría posterior de comunidades y actividades; no se confunde con el estado de aprobación del huerto.
- El retiro del catálogo es lógico, no eliminación de registros referenciados por siembras existentes.
- Las cuentas demo de desarrollo no se crean con `NODE_ENV=production`; los administradores públicos son aprovisionados mediante secretos exclusivos del entorno.
- El [PR #87](https://github.com/ItsLeonel/OptiCode-Kawsapacha/pull/87) preparó y publicó el servicio HTTPS en Railway. [Aplicación](https://harmonious-trust-production-c46a5bad.up.railway.app/). La prueba de acceso y salud fue confirmada el 28/12/2026; las comprobaciones físicas completas se mantienen según [matriz QA](casos-prueba-y-resultados-v2.md).
