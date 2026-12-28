# Kawsapacha — Documentación Versión 2 (Iteración 2)

**Proyecto:** Kawsapacha — Mi Huerto Vivo  
**Equipo:** OptiCode · Escuela Politécnica Nacional (EPN)  
**Asignatura:** ISWD652 Calidad de Software · Período 2026B  
**Rama de entrega:** `main` (PR #83, #86 y #87 integrados)  
**Fecha de actualización:** 28/12/2026

> La documentación de la **Versión 1** se conserva intacta en el resto de `docs/`. Esta carpeta (`docs/v2/`) reúne todos los entregables actualizados de la **segunda iteración**.

## Acceso y revisión

- [Aplicación publicada](https://harmonious-trust-production-c46a5bad.up.railway.app/) y [estado API](https://harmonious-trust-production-c46a5bad.up.railway.app/api/health). Ambos comprobados el 28/12/2026.
- [Guía del grupo evaluador](guia-evaluacion-v2.md) · [Informe académico V2](../informe/Proyecto-Version2-OptiCode.docx) · [Código congelado V2](../../codigo-v2/README.md).

## Índice de entregables V2

| Documento | Responsable principal | Contenido |
| --- | --- | --- |
| [plan-iteracion-2.md](plan-iteracion-2.md) | Leonel Morales (`ItsLeonel`) | Plan de iteración 2, roles, alcance, HITOS y exclusiones justificadas. |
| [iso-25010-2023-requisitos-calidad.md](iso-25010-2023-requisitos-calidad.md) | Leonardo Lugmaña (`kened-leonardo`) + equipo | Revisión de las **9 características y 40 subcaracterísticas ISO/IEC 25010:2023**, priorización y requisitos verificables (`RNF-01` a `RNF-17`). |
| [historias-usuario-v2.md](historias-usuario-v2.md) | Leonardo Lugmaña (`kened-leonardo`) | Historias de usuario actualizadas y nuevas (`HU-032` a `HU-046`), con criterios de aceptación funcionales y de calidad. |
| [arquitectura-y-diseno-v2.md](arquitectura-y-diseno-v2.md) | Ronny Veloz (`Rodni15`) + Dylan Maldonado (`DylanIMM`) | Arquitectura monolito modular (dominios TypeScript), fronteras frontend/Phaser, DER actualizado, contratos API V2 y controles de seguridad/fiabilidad. |
| [herramientas-y-tecnologias-v2.md](herramientas-y-tecnologias-v2.md) | Ronny Veloz (`Rodni15`) + Santiago Guamán (`TonyTiago`) | Inventario completo y versionado de tecnologías, librerías, pruebas, CI/CD y despliegue. |
| [casos-prueba-y-resultados-v2.md](casos-prueba-y-resultados-v2.md) | Santiago Guamán (`TonyTiago`) | Catálogo ampliado de casos funcionales y de calidad + resultados reales de ejecución automatizada. |
| [guia-despliegue-v2.md](guia-despliegue-v2.md) | Santiago Guamán (`TonyTiago`) + Leonel Morales (`ItsLeonel`) | Guía Docker Compose + Caddy + HTTPS, checklist multidispositivo y empaquetado final de carpetas V2. |

---

## Matriz de trazabilidad — Retroalimentación General V1 → Versión 2

| # | Requisito de la retroalimentación V1 | Estado V2 | Evidencia técnica principal |
| --- | --- | --- | --- |
| 1 | Nombre del software | ✅ Cumplido | **Kawsapacha — Mi Huerto Vivo** en interfaz, documentación y metadatos. |
| 2 | Mapa del Ecuador con los huertos aprobados | ✅ Cumplido | `GET /api/gardens-map` filtra `reviewStatus=APPROVED`, `frontend/src/shared/components/EcuadorGardensMap.tsx`, integrado en `CommunitiesPage.tsx` y `DirectoryAndGardensSection.tsx`. |
| 3 | Huerto virtual que refleje tipo, tipo de cerca y plantas sembradas | ✅ Cumplido | `scene-painter.ts`, `garden-feature-placements.ts` (4 regiones × 4 modalidades × 5 tipos de cerca y 6 parcelas). |
| 4 | Visualización de rankings | ✅ Cumplido | `GET /api/communities/ranking` (PR #83) y `RankingSection.tsx` (mejorado en V2 con `<select>` de las 24 provincias). |
| 5 | Enseñanza de saberes ancestrales y usos medicinales | ✅ Cumplido | `RegionalCatalog.tsx` (30 especies), `BotanicalSignage.tsx` (Anexo 5 MSP 2017), `community-knowledge` + `KnowledgeSection.tsx` (PR #83). |
| 6 | Actividades con evidencias: preparación, siembra, cuidados, **baño de las plantas**, cosecha, limpieza, secado y empaquetado con calendario lunar y saberes | ✅ Cumplido | `plant_bath` integrado en backend/frontend/MSP/lunar, poscosecha en 5 etapas (`postharvest-cycle.ts`), `lunarPhase` y `ancestralPractice` en `ActivityModal.tsx` y `GardenHistory.tsx`. |
| 7 | Gamificación: misiones, **retos**, actividades completadas, **horas trabajadas** | ✅ Cumplido | `hoursWorked` en `GardenActivity`, `stats` (`completedActivitiesTotal`, `totalHoursWorked`, `completedByType`) y `challenges` (`MissionDefinition`) en `rewards.service.ts` y `RewardsDashboard.tsx`. |
| 8 | Validación de veracidad de huertos por MSP | ✅ Implementado | `ADMIN_MSP` revisa cada huerto, aprueba o rechaza con motivo, auditoría y notificación. Los huertos pendientes/rechazados no aparecen en el mapa público. [PR #86](https://github.com/ItsLeonel/OptiCode-Kawsapacha/pull/86). |
| 9 | Foro con mecanismo de moderación | ✅ Cumplido | `forum` (PR #83), `ForumSection.tsx`, `AdminMspCommunityInbox.tsx`, sanitización XSS, reportes y escalamiento a `ADMIN_MSP`. |
| 10 | Gestión de catálogo general de plantas medicinales | ✅ Implementado | Consulta pública de fichas activas; `ADMIN_MSP` crea, edita y retira especies por baja lógica, con fuente y validación de duplicados. [PR #86](https://github.com/ItsLeonel/OptiCode-Kawsapacha/pull/86). |
| 11 | Gestión de bodega: herramientas, implementos, semillas y abonos | ✅ Cumplido | 5 categorías (`TOOL`, `IMPLEMENT`, `SEED`, `FERTILIZER`, `SUPPLY`), validación de dominio (`resource.ts`), roles unificados (`RESPONSABLE` gestiona; `PARTICIPANTE` solo lectura) y `role="alertdialog"` en `CommunityWarehouse.tsx`. |
| 12 | Aceptación de términos y condiciones al registrarse | ✅ Cumplido | `termsAcceptedAt`/`termsVersion` en `User`, validación server-side (`auth-rules.ts`), checkbox + modal legal en `AuthForm.tsx`. |
| 13 | Aceptación de uso de datos personales al registrarse | ✅ Cumplido | `privacyAcceptedAt`/`privacyVersion` en `User`, validación server-side, checkbox + modal legal en `AuthForm.tsx`. |
| 14 | Aceptación de reglas de participación en el foro al registrarse | ✅ Cumplido | `forumRulesAcceptedAt`/`forumRulesVersion` en `User`, alineado con `FORUM_PARTICIPATION_RULES_C11`, checkbox + modal legal en `AuthForm.tsx`. |
| 15 | Visualización de fuentes de información | ✅ Cumplido | `SourcesModal.tsx` accesible en `AuthPage.tsx` y `CommunitiesPage.tsx`, además de fuentes por especie en `RegionalCatalog.tsx` y Anexo 5 en `BotanicalSignage.tsx`. |

### Cobertura de características de calidad exigidas (ISO/IEC 25010:2023)

| Característica priorizada | Subcaracterísticas exigidas | Implementación destacada en V2 |
| --- | --- | --- |
| **Capacidad de interacción** | Facilidad de operación, protección contra errores, involucramiento, inclusividad | Mensajes de error completos por campo (`role="alert"`), `role="alertdialog"` en bodega, modales con `Escape` y foco, botones ≥44 px, retos/horas en `Mi Camino Verde`, `SourcesModal`. |
| **Fiabilidad** | Ausencia de fallos, disponibilidad | Migración aditiva sin pérdida de datos, limpieza de archivos huérfanos si falla la validación o BD, `GET /api/health` verificando SQLite + `uploads`, `INVALID_JSON` en `error.middleware.ts`. |
| **Seguridad** | Confidencialidad, integridad, autenticidad | `GET /api/communities/:id` oculta coordenadas y correos a no miembros; `GET /api/gardens-map` redondea coordenadas sin PII; `magic bytes` + UUID en subidas; cabeceras `nosniff` y `CSP: default-src 'none'` en `/uploads`; rate limiting en `/api/auth`; CORS estricto en producción. |
| **Mantenibilidad** | Modularidad, fácil de analizar, fácil de modificar, capacidad para ser probado | dominios TypeScript backend (0 ciclos en CI), `0` imports `feature → feature` en frontend, pruebas unitarias + integración + E2E ampliadas y scripts estáticos en CI. |
| **Flexibilidad** | Adaptabilidad, escalabilidad | Diseño responsive (360/768/1366+), `<select>` provincial, índices SQLite (`[province, kind]`, `[communityId, category]`), límites/paginación en APIs y despliegue contenerizado Docker + Caddy. |
