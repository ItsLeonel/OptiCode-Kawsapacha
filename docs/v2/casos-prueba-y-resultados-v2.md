# Casos de Prueba y Resultados — Kawsapacha V2 (Iteración 2)

**Responsable:** Santiago Guamán (`TonyTiago`) · **Revisión:** Leonel Morales (`ItsLeonel`)  
**Línea base ejecutada:** `feature/v2-iteracion-2` (20/12/2026); cierre PR #86 y #87 (21/12/2026), verificación de acceso el 28/12/2026  
**Nota:** la sección 2 conserva resultados históricos comparables; la sección 4 registra las verificaciones posteriores.  
**Entorno local:** Windows · Node.js `v26.14.0` · SQLite (`backend/prisma/kawsapacha.db`, 10 migraciones) · Chromium vía Playwright.

> Los resultados mostrados corresponden a ejecuciones reales realizadas al cierre de la implementación de la Iteración 2. Ningún caso manual o externo pendiente se reporta como aprobado.

---

## 1. Catálogo ampliado de casos de prueba V2 (Funcionales + ISO/IEC 25010:2023)

| ID | Tipo | HU / RNF | Escenario verificado | Resultado esperado | Archivo / suite | Estado |
| --- | --- | --- | --- | --- | --- | --- |
| **CP-V2-01** | Funcional / Seguridad | `HU-032`, `RNF-01`, `RNF-10` | Registro omitiendo términos, datos personales o reglas del foro | `400 VALIDATION_ERROR` con mensaje por campo en `error.details`; al aceptar los 3, `201` y persistencia de `*AcceptedAt` y `*Version` (`v2.0-2026`, `c11-v2.0-2026`) | `backend/tests/v2-features-and-quality.test.cjs` | ✅ Aprobado |
| **CP-V2-02** | Funcional / Interacción | `HU-032`, `RNF-01`, `RNF-02` | Validación en formulario de registro con mensajes completos y modal de reglas del foro | Se muestran los 3 errores completos; el modal `role="dialog"` marca el checkbox al pulsar «Aceptar y continuar» | `frontend/tests/v2-iteration2.spec.ts`, `v2-quality-and-features.unit.spec.ts` | ✅ Aprobado |
| **CP-V2-03** | Funcional / Protección | `HU-040`, `RNF-02`, `RNF-15` | Apertura del modal «Fuentes de información» y verificación de referencias versionadas | Muestra `MSP Ecuador (2017)` e `ISO/IEC 25010:2023`, con cierre accesible | `frontend/tests/v2-iteration2.spec.ts`, `v2-quality-and-features.unit.spec.ts` | ✅ Aprobado |
| **CP-V2-04** | Funcional | `HU-033`, `HU-034` | Registro de `plant_bath` con `hoursWorked` válido (`1.5 h`) e inválido (`0`, `25`), cálculo de `lunarPhase` y recomendación lunar menguante | Inválidos devuelven `400`; válido devuelve `201`, `reviewStatus='APPROVED'`, `reviewedAt=null`, `pointsAwarded=8`, `lunarPhase` poblada y asesoría lunar menguante activa | `backend/tests/v2-features-and-quality.test.cjs`, `frontend/tests/v2-quality-and-features.unit.spec.ts` | ✅ Aprobado |
| **CP-V2-05** | Funcional / Fiabilidad | `HU-033`, `HU-034` | Totales en `GET /api/users/me/rewards` (`totalHoursWorked`, `completedActivitiesTotal`, `completedByType.plant_bath`, reto `challenge-bath`) y reversión MSP | Antes: `1.5 h`, `1` actividad, reto en `1`. Tras `reviewActivity(..., 'REJECTED', ...)`: `pointsReverted = -8`, puntos `0`, horas `0`, actividades `0` | `backend/tests/v2-features-and-quality.test.cjs` | ✅ Aprobado |
| **CP-V2-06** | Funcional / Interacción | `HU-035`, `RNF-01` | Bodega comunitaria con 5 categorías (`TOOL`, `IMPLEMENT`, `SEED`, `FERTILIZER`, `SUPPLY`), validaciones y aislamiento entre comunidades | Las 5 categorías retornan `201`; categoría inválida o cantidad `0` devuelven `400` con `error.details`; recurso inexistente devuelve `404` | `backend/tests/v2-features-and-quality.test.cjs` | ✅ Aprobado |
| **CP-V2-07** | Funcional / Seguridad | `HU-036`, `RNF-07`, `RNF-14` | Consulta pública `GET /api/gardens-map?province=Pichincha` | Devuelve `total=1`, coordenadas redondeadas (`-0.22`, `-78.512`), cercas, conteo y nombres de especies; omite `email` y `createdById` | `backend/tests/v2-features-and-quality.test.cjs` | ✅ Aprobado |
| **CP-V2-08** | Seguridad | `HU-041`, `RNF-06` | Privacidad en `GET /api/communities/:id` para usuario no miembro vs. miembro | No miembro recibe `latitude/longitude = null` y `user.email = undefined`; miembro ve coordenadas exactas y correo | `backend/tests/v2-features-and-quality.test.cjs`, `community-application.test.cjs` | ✅ Aprobado |
| **CP-V2-09** | Seguridad / Fiabilidad | `HU-041`, `HU-042`, `RNF-05`, `RNF-08` | Subida de archivo falso `.png` en actividad y subida PNG real válida | Falso rechazado con `400 INVALID_FILE_TYPE` y sin residuos en `uploads/activities`; real aceptado y servido con `X-Content-Type-Options: nosniff` | `backend/tests/v2-features-and-quality.test.cjs`, `entity-photos.test.cjs` | ✅ Aprobado |
| **CP-V2-10** | Seguridad | `HU-041`, `RNF-09` | Limitación de tasa (`createRateLimiter`) al superar umbral de intentos | Secuencia `[200, 200, 429]` con cabecera `Retry-After` presente | `backend/tests/v2-features-and-quality.test.cjs` | ✅ Aprobado |
| **CP-V2-11** | Fiabilidad | `HU-042`, `RNF-03` | `GET /api/health` con verificación de BD y almacenamiento físico | `200`, `status: 'ok'`, `db: 'connected'`, `storage: 'accessible'`, `uptimeSeconds` numérico | `backend/tests/v2-features-and-quality.test.cjs` | ✅ Aprobado |
| **CP-V2-12** | Fiabilidad | `HU-042`, `RNF-04` | Envío de cuerpo JSON malformado a `POST /api/auth/login` | `400 INVALID_JSON` sin error `500` ni stack trace | `backend/tests/v2-features-and-quality.test.cjs` | ✅ Aprobado |
| **CP-V2-13** | Funcional / Seguridad | `HU-037`, `HU-038`, `HU-039` | Foro (XSS, aislamiento, moderación), experiencias privadas, eventos, saberes, ranking y talentos (PR #83) | 6/6 pruebas de ecosistema comunitario en verde | `backend/tests/community-ecosystem.test.cjs` | ✅ Aprobado |
| **CP-V2-14** | Flexibilidad | `HU-043`, `RNF-13` | Pantalla de bienvenida sin desbordamiento horizontal en `360px`, `768px` y `1366px` | `scrollWidth <= innerWidth + 1` en los tres anchos | `frontend/tests/v2-iteration2.spec.ts` | ✅ Aprobado |
| **CP-V2-15** | Funcional / Regresión | `HU-001`–`HU-031` | Fotos regionales, editor de plantas, pasaporte y PoC del huerto Phaser | 3/3 fotos regionales, 1/1 editor, 1/1 pasaporte, 16/16 escenarios producción y 32/32 PoC en verde | Playwright (`regional-photos`, `passport-ui`, `plant-editor-ui`, `my-garden`, `test:garden-poc`) | ✅ Aprobado |
| **CP-V2-16** | Mantenibilidad | `HU-044`, `RNF-11` | Verificación estática de fronteras arquitectónicas y snapshot SQLite | 0 ciclos backend, 0 violaciones frontend, 4 fachadas legadas sin cambios, integridad SQLite `ok` | `check-architecture.cjs`, `check-frontend-architecture.cjs`, `check-legacy-facades.cjs`, `verify-local-snapshot.cjs` | ✅ Aprobado |
| **CP-V2-17** | Manual / Despliegue | `RNF-13`, `RNF-16` | Revisión real en navegadores móviles físicos (cámara, táctil) y HTTPS público con `CORS_ORIGIN` restringido | Sin errores visuales ni CORS en dominio público | HTTPS y salud pública comprobados el 28/12/2026; falta batería física completa | 🟡 Parcial |
| **CP-V2-18** | Seguridad / Fiabilidad | `HU-041`, `RNF-17` | Cambio de cuenta (`Usuario A` → `Usuario B`) y cierre de sesión en una segunda pestaña del mismo navegador | La primera pestaña sincroniza la identidad, redirige a `#mi-jardin` (o Bienvenida al cerrar) sin recargar y sin mezclar JWT | `frontend/tests/v2-iteration2.spec.ts` | ✅ Aprobado |
| **CP-V2-19** | Seguridad / RBAC | `HU-035`, `HU-041`, `RNF-17` | Permisos unificados de `PARTICIPANTE` (sin `CUIDADOR`): lectura de bodega vs. escritura en bodega, comunidad y terreno | `GET /resources` devuelve `200`; `POST /resources`, `PUT /communities/:id` y `PUT /gardens/:id` devuelven `403` | `backend/tests/v2-features-and-quality.test.cjs`, `architecture-access-application.test.cjs` | ✅ Aprobado |
| **CP-V2-20** | Funcional / Seguridad | `HU-045` | Aprobación/rechazo individual por MSP y mapa público | Motivo obligatorio para rechazo, auditoría/notificación, solo aprobados se publican; no MSP denegado | [PR #86](https://github.com/ItsLeonel/OptiCode-Kawsapacha/pull/86) | ✅ Validado en prueba automatizada |
| **CP-V2-21** | Funcional / Seguridad | `HU-046` | Alta, edición y retiro de especies por MSP | Fuente (nombre/etiqueta) y región obligatorias, duplicados rechazados, retiro sin perder historial; no MSP denegado | [PR #86](https://github.com/ItsLeonel/OptiCode-Kawsapacha/pull/86) | ✅ Validado en prueba automatizada |

---

## 2. Resultados reales de ejecución automatizada

### 2.1 Verificación estática, arquitectura y snapshot de base de datos

| Comando / script | Resultado | Detalle |
| --- | --- | --- |
| `node tools/check-frontend-architecture.cjs` | ✅ PASS | `154` archivos `features`, `21` Phaser, `25` `shared`; **0 violaciones**. |
| `node backend/scripts/check-architecture.cjs` | ✅ PASS | `19` dominios TS, `36` referencias cross-module; **0 ciclos**. |
| `node tools/check-legacy-facades.cjs` | ✅ PASS | `251` archivos inspeccionados; 4 fachadas sin cambios (`3`, `3`, `2`, `16` consumidores). |
| `node tools/verify-local-snapshot.cjs --db backend/prisma/kawsapacha.db --uploads backend/uploads` | ✅ PASS | `sqliteIntegrity: "ok"`, `foreignKeyViolations: 0`, `21` tablas V1 verificadas, `30` especies, `7` `mission_definitions`, `0` problemas. |

### 2.2 Backend (TypeScript + Node Test Runner)

| Comando | Resultado | Detalle |
| --- | --- | --- |
| `npm.cmd run typecheck` (backend) | ✅ PASS | 0 errores de tipos. |
| `npm.cmd run test:activities` (backend) | ✅ PASS | 100 % — catálogo, calendario lunar, recompensas/misiones, actividades y RBAC MSP Fase 4.5. |
| `npm.cmd test` (backend, compilación + 30 archivos de test) | ✅ PASS | **98/98 aprobados, 0 fallidos** (`4580.70 ms`), incluyendo `entity-photos.test.cjs` (8/8), `v2-features-and-quality.test.cjs` (9/9 subtests + padre = 10/10, con verificación RBAC `PARTICIPANTE`), `community-ecosystem.test.cjs` (6/6) y todos los contratos/dominios V1. |

### 2.3 Frontend (TypeScript, Build, Unit y Playwright E2E)

| Comando | Resultado | Detalle |
| --- | --- | --- |
| `npm.cmd run typecheck` (frontend) | ✅ PASS | 0 errores de tipos. |
| `npm.cmd run build` (frontend) | ✅ PASS | `vite v7.3.7` compilado en `7.06 s`. |
| `npm.cmd run test:unit` (frontend) | ✅ PASS | **85/85 aprobados** (`5.5 s`), incluye `v2-quality-and-features.unit.spec.ts`. |
| `npm.cmd run test:regional-photos -- --reporter=line` | ✅ PASS | **3/3 aprobados** (`41.4 s`). *(Se corrigió import preexistente en `frontend/tests/regional-photos-server.ts:22` tras el refactor V1 de Prisma.)* |
| `npm.cmd run test:garden-poc -- --reporter=line --max-failures=4` | ✅ PASS | **32/32 aprobados** (`3.5 m`). |
| `npx.cmd playwright test --config playwright.config.ts tests/v2-iteration2.spec.ts tests/passport-ui.spec.ts tests/plant-editor-ui.spec.ts --reporter=line` | ✅ PASS | **5/5 aprobados** (`22.4 s`): `v2-iteration2.spec.ts` (**3/3**, incluyendo sincronización de sesión multipestaña), `passport-ui.spec.ts` (1/1) y `plant-editor-ui.spec.ts` (1/1). |
| `npx.cmd playwright test --config playwright.config.ts tests/my-garden.spec.ts --reporter=line` *(corrida ampliada previa)* | ⚠️ 19 aprobados / 7 fallidos preexistentes | Checks CI en verde (bienvenida, menú principal, Mis plantas y `16/16` escenarios de producción `ground/pots/vertical/hanging × sierra/costa/oriente/galapagos`). Resultado histórico previo a la corrección. Los siete fallos se resolvieron posteriormente en PR #86; ver sección 4. |

---

## 3. Incidencias preexistentes detectadas y pruebas pendientes

### 3.1 Fallos preexistentes en `frontend/tests/my-garden.spec.ts` (no causados por V2)

Durante la ejecución ampliada de `my-garden.spec.ts` fuera del filtro habitual de CI aparecieron **7 fallos preexistentes**:

1. **6× `my-garden.spec.ts:81`** (`responsive y teclado de producción: 320/390/768/1024/1366/1672px`): al presionar `ArrowDown`, la prueba espera foco en el slot `nth(3)` pero permanece inactivo.
2. **1× `my-garden.spec.ts:98`**: busca el botón de acción rápida etiquetado `'Pasaporte Vivo'`, etiqueta que cambió en iteraciones previas de la V1.

Estos fallos corresponden a la ejecución histórica del 20/12. El PR #86 corrigió y reejecutó la suite completa; la evidencia CI posterior confirma su cierre (sección 4).

### 3.2 Ajustes realizados durante las pruebas de la Iteración 2

- **`frontend/tests/regional-photos-server.ts:22`**: actualizado el import antiguo `../../backend/dist/config/prisma` a `../../backend/dist/infrastructure/database/prisma`, permitiendo ejecutar `test:regional-photos` en verde (`3/3`).
- **`docs/casos-prueba/scripts-v2/api-cases.mjs` y `ui-cases.spec.ts`**: actualizados para enviar y marcar los 3 consentimientos obligatorios del registro V2.
- **`backend/tests/entity-photos.test.cjs` y `frontend/tests/regional-photos.spec.ts`**: actualizados para incluir los 3 consentimientos obligatorios del registro V2.
- **`backend/tests/v2-features-and-quality.test.cjs`**: alineado con el envelope real de errores (`error.details`), el signo negativo de `reviewActivity(..., 'REJECTED', ...).pointsReverted` (`-8`) y ampliado con verificación RBAC de `PARTICIPANTE` (`200` lectura bodega, `403` escritura bodega/comunidad/terreno).
- **Correcciones derivadas de pruebas manuales V2:**
  - **Sincronización de sesión entre pestañas** (`subscribeSessionChange` en `transport.ts`, `App.tsx` y `AdminPortalRoot.tsx`) + prueba E2E real con dos pestañas en `v2-iteration2.spec.ts`.
  - **Unificación de roles comunitarios** a `RESPONSABLE` y `PARTICIPANTE` (eliminación de `CUIDADOR` en backend, frontend, pruebas y docs) y controles *fail-closed* en `RealGardenPage.tsx`, `CommunityWarehouse.tsx` y `plant-actions.ts`.
  - **Creación de comunidad propia desde `PARTICIPANTE`:** `setup-actions.ts` ahora usa `POST` cuando no hay `id` explícito (antes enviaba `PUT` a la comunidad ajena), reinicia el conteo a `1 persona (Responsable)` y muestra el mensaje de error completo del servidor en `CommunityForm.tsx`.
  - **Pulido de interfaz y catálogo completo:** retirados avisos académicos/técnicos y códigos internos visibles al usuario final (`EPN`, `SQLite`, `base de datos`, `C-03`, `C-11`, `v2.0-2026`); encuadrado *Consentimientos y normas* dentro de su tarjeta; eliminadas superposiciones en los botones de Comunidad y en *Fuentes de información* frente a las flores decorativas; y habilitadas las **30 especies** del catálogo al registrar una planta (priorizando primero las de la región del huerto).

### 3.3 Pruebas pendientes del equipo (requieren entorno externo o dispositivos físicos)

- HTTPS público y prueba de humo sobre `/api/health`: completados en Railway (véase sección 4). Falta verificación manual completa de CORS/cámara/táctil sobre dispositivos reales.
- Validación manual exploratoria en **celular físico** (Android/iOS: cámara, subida de evidencias, legibilidad de modales y mapa del Ecuador), **tableta** y distintos navegadores (Chrome, Firefox, Edge, Safari).
- Carga exploratoria en entorno local realizada el 21/12 (ver evidencia de sección 4); no equivale a una prueba de carga en producción. La copia congelada `codigo-v2/` está en `main`.

## 4. Cierre posterior y verificación de entrega (21–28/12/2026)

| Validación | Resultado | Evidencia |
| --- | --- | --- |
| Backend CI #400 | ✅ SUCCESS | [Ejecución](https://github.com/ItsLeonel/OptiCode-Kawsapacha/actions/runs/50890251411) |
| Frontend CI #812 | ✅ SUCCESS | [Ejecución](https://github.com/ItsLeonel/OptiCode-Kawsapacha/actions/runs/50890251357) |
| Regresión crítica #151 | ✅ SUCCESS | [Ejecución](https://github.com/ItsLeonel/OptiCode-Kawsapacha/actions/runs/50890251305) |
| Docker CI #338 | ✅ SUCCESS | [Ejecución](https://github.com/ItsLeonel/OptiCode-Kawsapacha/actions/runs/50890251446) |
| `my-garden.spec.ts`: siete escenarios previamente fallidos | ✅ Resueltos | [Frontend CI #810](https://github.com/ItsLeonel/OptiCode-Kawsapacha/actions/runs/50887963088), [PR #86](https://github.com/ItsLeonel/OptiCode-Kawsapacha/pull/86) |
| QA P-001–P-017 y P-018–P-021 | ✅ 13/13 E2E agrupadas; 4/4 API, 31/31 pasos | [PR #86](https://github.com/ItsLeonel/OptiCode-Kawsapacha/pull/86) (entorno local temporal) |
| Panel MSP / responsive | ✅ Revisión y CRUD en Chromium, 390/768/1440 px; cierre de sesión 6/6 | [PR #86](https://github.com/ItsLeonel/OptiCode-Kawsapacha/pull/86) (emulación, no dispositivos físicos) |
| Railway Docker smoke | ✅ SUCCESS | [Ejecución](https://github.com/ItsLeonel/OptiCode-Kawsapacha/actions/runs/50907692322) |
| Carga básica de lectura | ✅ 3385 solicitudes, 0 errores, p95 total ≤13,94 ms | [Evidencias locales](../casos-prueba/evidencias/qa-cierre-v2-2026-12-21/README.md) |
| Publicación HTTPS y salud | ✅ Bienvenida, API `ok`, BD `connected`, almacenamiento `accessible` | [Producto](https://harmonious-trust-production-c46a5bad.up.railway.app/) · [Salud](https://harmonious-trust-production-c46a5bad.up.railway.app/api/health); verificado el 28/12/2026 10:14 (Ecuador) |
| CP-V2-17 completo | 🟡 Parcial | Pendiente batería física completa y revisión manual de cámara/táctil y CORS; sin declarar aprobación no demostrada. |

Las cuatro validaciones del PR #86 citadas arriba corresponden al HEAD `b15beeb`. El ciclo de publicación está en el [PR #87](https://github.com/ItsLeonel/OptiCode-Kawsapacha/pull/87). Los resultados de CI, la carga local y la comprobación pública de disponibilidad representan alcances distintos; no se suman como una única suite ni se presentan como pruebas físicas completas.
