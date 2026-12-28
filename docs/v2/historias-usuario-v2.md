# Historias de Usuario — Kawsapacha V2 (Iteración 2)

**Responsable:** Leonardo Lugmaña (`kened-leonardo`) · **Revisor:** Leonel Morales (`ItsLeonel`)  
**Nota:** Las historias `HU-001` a `HU-031` de la V1 se conservan en [docs/historias-usuario/historias-usuario-v1.md](../historias-usuario/historias-usuario-v1.md). A continuación se documentan las nuevas historias y actualizaciones de la **Iteración 2**, incluyendo criterios de aceptación funcionales y de calidad (**ISO/IEC 25010:2023**).

---

### HU-032 — Aceptación de términos, datos personales y reglas del foro en el registro
- **Como** persona visitante que desea registrarse, **quiero** leer y aceptar explícitamente los términos y condiciones, la política de uso de datos personales y las reglas de participación en el foro, **para** crear mi cuenta de forma informada y responsable.
- **Criterios de aceptación (Funcionales + RNF-01, RNF-02, RNF-10):**
  - El formulario de registro muestra 3 checkboxes obligatorios con enlace modal a cada documento completo y su versión (`v2.0-2026` / `c11-v2.0-2026`).
  - Los modales se cierran con `Escape`, botón cerrar o «Aceptar y continuar».
  - Si falta cualquiera de los 3 consentimientos, cliente y servidor (`POST /api/auth/register`) rechazan el registro con `400 VALIDATION_ERROR` y mensaje específico por campo en `error.details`.
  - Con los 3 aceptados, SQLite guarda `*AcceptedAt` y `*Version` en `users`.

### HU-033 — Actividad «Baño de las plantas» y trazabilidad lunar/ancestral
- **Como** integrante de un huerto comunitario, **quiero** registrar la actividad «Baño de las plantas» indicando el preparado natural, la fase lunar orientativa y los saberes ancestrales aplicados, **para** documentar el ciclo completo de cuidado medicinal.
- **Criterios de aceptación (Funcionales + flujo MSP no bloqueante):**
  - `plant_bath` se permite solo sobre plantas activas registradas.
  - Guarda opcionalmente `bathPreparation`, `ancestralPractice` y `lunarPhase` (calculada automáticamente según `performedDate` en `America/Guayaquil`, con carácter **orientativo**).
  - Nace con `reviewStatus = 'APPROVED'` y `reviewedAt = null`, acreditando **+8 Semillas de vida** (sujeto a límite diario).
  - Aparece en Bitácora con filtro y chips (`⏱`, `🌙`), y el MSP puede auditarla o invalidarla revirtiendo exactamente los `-8` puntos.

### HU-034 — Horas trabajadas, actividades completadas y retos agroecológicos
- **Como** integrante de la comunidad, **quiero** registrar las horas trabajadas en cada actividad y consultar mis retos y totales en «Mi Camino Verde», **para** visibilizar el esfuerzo real aportado al huerto.
- **Criterios de aceptación:**
  - `hoursWorked` es opcional, validado entre `0.25` y `16` horas en cliente y servidor (error `400` claro fuera de rango).
  - `GET /api/users/me/rewards` devuelve `stats` (`completedActivitiesTotal`, `totalHoursWorked`, `distinctActivityTypes`, `completedByType`) y `challenges` (4 retos calculados desde `MissionDefinition` publicadas).
  - Al anular o rechazar MSP una actividad, se recalculan inmediatamente las horas, conteos y retos.

### HU-035 — Bodega comunitaria con 5 categorías y permisos por rol
- **Como** responsable de comunidad, **quiero** gestionar herramientas, implementos, semillas, abonos y otros insumos/cosechas en la bodega, **para** llevar un inventario claro según mi rol.
- **Criterios de aceptación (Funcionales + RNF-01, RNF-02):**
  - Categorías válidas: `TOOL` (Herramienta), `IMPLEMENT` (Implemento), `SEED` (Semilla / Esqueje), `FERTILIZER` (Abono) y `SUPPLY` (Otro insumo / Cosecha).
  - Filtros por categoría en la UI.
  - Roles comunitarios unificados (`RESPONSABLE` y `PARTICIPANTE`): solo `RESPONSABLE` crea, edita estado o elimina en la bodega; un `PARTICIPANTE` solo visualiza.
  - La eliminación usa diálogo accesible (`role="alertdialog"`) en lugar de `window.confirm`.
  - Backend valida campos (`400` con `error.details`) y pertenencia a comunidad (`404 NOT_FOUND`).

### HU-036 — Mapa del Ecuador con los huertos registrados
- **Como** usuario o visitante, **quiero** explorar un mapa interactivo del Ecuador con los huertos registrados, filtrables por región, provincia y modalidad, **para** conocer la red nacional de huertos medicinales sin exponer datos privados.
- **Criterios de aceptación (Funcionales + RNF-02, RNF-07, RNF-14):**
  - `GET /api/gardens-map` incluye únicamente huertos con `reviewStatus=APPROVED`, excluye comunidades rechazadas/suspendidas, redondea coordenadas a 3 decimales y no expone `email` ni `createdById`.
  - El componente `EcuadorGardensMap` muestra marcadores, agrupaciones provinciales, filtros accesibles (`<select>`) y tarjetas con nombre, comunidad, provincia/cantón, tipo, cerca y especies sembradas.

### HU-037 — Foro comunitario con mecanismo de moderación *(integrado vía PR #83)*
- **Como** integrante de una comunidad, **quiero** crear temas, responder y reportar contenido inapropiado bajo reglas claras, **para** intercambiar saberes en un espacio respetuoso y moderado.
- **Criterios de aceptación:** sanitización XSS (`sanitizePlainText`), aislamiento por comunidad (`403` a externos), moderación (`OPEN | CLOSED | HIDDEN`) por `RESPONSABLE`, escalamiento a bandeja `ADMIN_MSP`, auditoría y notificaciones.

### HU-038 — Ranking nacional y provincial de comunidades *(integrado PR #83 + mejora V2)*
- **Como** miembro de la comunidad, **quiero** consultar el ranking nacional y provincial por Semillas totales o promedio por integrante, **para** motivar la participación positiva.
- **Criterios de aceptación:** solo comunidades `APPROVED`, cálculo server-side sobre `RewardLedger` neto, desempates deterministas y `<select>` de las 24 provincias del Ecuador.

### HU-039 — Saberes ancestrales, experiencias, eventos y talentos *(integrado PR #83)*
- **Como** integrante de la comunidad, **quiero** proponer saberes con fuente, compartir experiencias con fotos privadas, participar en eventos/mingas y declarar talentos, **para** fortalecer el aprendizaje intercultural.
- **Criterios de aceptación:** `originType` nunca se autocertifica como `MSP_VALIDATED`; fotos de experiencias y evidencias de talentos servidas solo por endpoints autenticados; sin otorgar puntos agrícolas indebidos por experiencias.

### HU-040 — Visualización consolidada de fuentes de información
- **Como** persona usuaria o evaluadora, **quiero** consultar en cualquier momento todas las fuentes técnicas, botánicas, normativas y cartográficas del proyecto, **para** verificar la rigurosidad y carácter educativo de la aplicación.
- **Criterios de aceptación (RNF-15):** modal accesible `SourcesModal` desde bienvenida y comunidad citando MSP 2017, ISO/IEC 25010:2023, DPA 2026, cálculo lunar y aviso no médico.

### HU-041 a HU-044 — Historias de calidad transversales (ISO/IEC 25010:2023)
- **HU-041 (Seguridad):** Como administrador técnico, quiero protección contra fuerza bruta (`429`), validación de magic bytes, cabeceras seguras en `/uploads`, ocultamiento de PII en `GET /api/communities/:id`, CORS estricto en producción, sincronización de sesión multipestaña (`subscribeSessionChange`) y RBAC comunitario *fail-closed* unificado (`RESPONSABLE` / `PARTICIPANTE`).
- **HU-042 (Fiabilidad):** Como persona usuaria, quiero que `GET /api/health` verifique SQLite y almacenamiento, que errores de JSON devuelvan `400 INVALID_JSON` y que no queden archivos huérfanos ante errores.
- **HU-043 (Interacción e inclusividad):** Como persona usuaria en móvil o teclado, quiero mensajes de error completos por campo, navegación por teclado, cierre con `Escape`, controles ≥44 px y layout sin desbordamiento horizontal en 360/768/1366 px.
- **HU-044 (Mantenibilidad y flexibilidad):** Como desarrollador, quiero mantener fronteras limpias (0 ciclos backend, 0 imports `feature → feature`), índices SQLite en consultas crecientes y suites automatizadas reproducibles.

### HU-045 — Revisión individual de huertos por MSP (PR #86)
- **Como** administrador MSP, **quiero** consultar y decidir sobre las fichas de huertos registrados, **para** controlar su publicación y notificar al responsable.
- **Criterios de aceptación:**
  - Los huertos nuevos o migrados sin decisión quedan en `PENDING`; la bandeja permite buscar y filtrar por estado.
  - Solo `ADMIN_MSP` puede aprobar o rechazar; rechazar exige motivo, y una decisión repetida o ficha cambiada devuelve conflicto `409`.
  - Se registran estado, motivo, fecha y revisor, auditoría y notificación al creador.
  - Solo los huertos `APPROVED` se muestran en el mapa público.

### HU-046 — Gestión de especies medicinales (PR #86)
- **Como** administrador MSP, **quiero** crear, editar y retirar fichas del catálogo, **para** mantener información trazable y vigente.
- **Criterios de aceptación:**
  - Solo `ADMIN_MSP` puede modificar fichas; la consulta pública sigue disponible para fichas activas.
  - Nombre común, científico, fuente y al menos una región son obligatorios; URL de fuente opcional y válida HTTP/HTTPS. Un nombre científico activo duplicado devuelve `409`.
  - La baja lógica retira la ficha de nuevas siembras y conserva cultivos históricos; alta, edición y retiro generan auditoría.
  - La sincronización de datos iniciales respeta las fichas administradas o retiradas.
