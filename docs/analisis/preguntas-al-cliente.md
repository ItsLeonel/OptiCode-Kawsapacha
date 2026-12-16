# Preguntas identificadas para el cliente — Kawsapacha V1

**Responsable:** Leonardo Lugmaña (Analista) · **Fecha:** 15/11/2026 · **Issue:** #2 ANA-001

> **Sobre el taller de definición del alcance:** el equipo no dispone de la presentación, el acta ni las notas del taller con el cliente. Por eso este documento **no registra respuestas del cliente**. Recoge las preguntas que surgen del análisis de la definición del proyecto «Huertos Medicinales Comunitarios» (ISWD652, 2026B) y de los [lineamientos MSP 2017](lineamientos-msp-aplicados.md). Mientras no haya respuesta, se aplica la **decisión provisional del equipo** indicada en cada fila.
>
> Si algún integrante conserva notas o capturas del taller, deben incorporarse aquí indicando la fuente.

| # | Tema | Pregunta para el cliente (MSP) | Decisión provisional V1 | HU |
|---|---|---|---|---|
| C-01 | Ranking | ¿Con qué criterio se ordena el ranking de comunidades: puntos, actividades, plantas, cosechas? | Fuera de V1; se define para la V2. | HU-018 |
| C-02 | Niveles | ¿Cuántos puntos o hitos se requieren para pasar de Aprendiz a Oficial y a Maestro? | Umbrales del equipo: 0, 100 y 300 puntos, calculados en el servidor. | HU-018 |
| C-03 | Talentos certificados | ¿Quién certifica un talento y con qué evidencia? | Se registra como texto declarado, sin certificación. | HU-007 |
| C-04 | Datos personales de integrantes | ¿Es necesario guardar fecha de nacimiento y género? ¿Con qué consentimiento? | Campos opcionales; no se publican. | HU-007 |
| C-05 | Huerto por comunidad | ¿Cada comunidad tiene un solo huerto o puede tener varios? | Un huerto activo por comunidad en la demo. | HU-008 |
| C-06 | Roles | ¿Qué puede hacer un integrante que no es responsable? ¿Existe un rol intermedio (cuidador)? | Roles Responsable, Cuidador y Participante; el Cuidador gestiona la bodega y registra cosechas. | HU-007 |
| C-07 | Validación de actividades | ¿Las actividades deben ser aprobadas antes de otorgar puntos? | Se otorgan al registrar, con límites diarios y sin duplicados; el MSP revisa después y puede invalidarlas, revirtiendo los puntos. | HU-017, HU-018 |
| C-08 | Calendario lunar | ¿La aplicación debe impedir actividades fuera de la fase lunar recomendada o solo sugerirla? | Solo sugerencia. | HU-023 |
| C-09 | Contenido medicinal | ¿Quién valida los usos, la preparación y las contraindicaciones del catálogo? | Contenido educativo con aviso de no recomendación médica. | HU-013 |
| C-10 | Rituales | ¿Cómo se deben registrar los rituales de siembra y de gratitud? | Se registran como actividades documentales con fecha, notas y foto opcional, sin puntos. | HU-025 |
| C-11 | Foro | ¿Quién designa al moderador y cuáles son las reglas de participación? | Fuera de V1. | — |
| C-12 | Fotografías | ¿Se pueden mostrar públicamente las fotos de los huertos y las plantas de otras comunidades? | Solo visibles para la comunidad propietaria. | HU-015 |
| C-13 | Bodega | ¿Qué debe registrar la bodega: solo inventario o también préstamos y consumos? | Inventario con cantidad y estado. | HU-021 |

**Uso en el informe:** esta tabla se presenta como «Preguntas abiertas al cliente» y demuestra el análisis de ambigüedades. No debe redactarse como si el cliente hubiera respondido.


---

## Propuestas técnicas implementadas en el módulo Comunidad (sujetas a ratificación del PM)

Para avanzar en `feature/comunidades-foro-experiencias` sin bloquear la entrega y manteniendo transparencia con el PM (`@ItsLeonel`), backend compartido (`@Rodni15`) y documentación (`@kened-leonardo`), se implementaron las siguientes propuestas verificables:

| Código | Propuesta técnica implementada | Estado para revisión |
|---|---|---|
| **C-01 (Ranking)** | Regla versionada `c01-v1-propuesta`: solo comunidades `APPROVED`; suma neta en servidor de `RewardLedger` (restando reversiones) asociadas a actividades válidas de los huertos de cada comunidad; vista total y normalizada por integrante activo; desempates deterministas (puntaje → actividades válidas → antigüedad → ID). | Implementada; pendiente ratificación escrita de `@ItsLeonel`. |
| **C-02 (Niveles)** | Reutilización directa de `rewards.service.ts` (Aprendiz 0 / Oficial 100 / Maestro 300) con nota aclaratoria explícita en la UI de que son umbrales locales del proyecto. | Implementada; alineada con `#43`/`#45`. |
| **C-03 (Talentos)** | Flujo de estados `DECLARED → PENDING_REVIEW → CERTIFIED / REJECTED / REVOKED` con evidencia privada autorizada e historial `MemberTalentHistory`. Solo `ADMIN_MSP` certifica o revoca; prohibida la autocertificación por `RESPONSABLE`. | Implementada; integrada en panel MSP (`#46`). |
| **C-04 (Privacidad)** | No se recopilan ni publican fecha de nacimiento ni género por defecto. En la ficha vista por terceros se oculta también el correo electrónico. | Implementada con principio de minimización de datos. |
| **C-11 (Foro)** | Reglas explícitas de participación visibles en la UI; `RESPONSABLE` modera su comunidad (ocultar/cerrar/reabrir y resolver reportes locales) y puede escalar a `ADMIN_MSP`. Toda decisión queda en `AuditLog` y dispara `Notification` real. | Implementada; lista para validación del PM. |
