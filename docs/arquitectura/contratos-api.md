# Contratos de API REST — Kawsapacha V1

**Responsable:** Ronny Veloz (`Rodni15`) — Backend  
**Colaborador Frontend:** Leonel Morales (`ItsLeonel`)  
**Responsable Documentación / Informe:** Leonardo Lugmaña (`kened-leonardo`)  
**Responsable QA:** Santiago Guamán (`TonyTiago`)  
**Fecha:** Noviembre 2026 — Milestone M1 / M2  

---

## 1. Convenciones Generales

### 1.1. URL Base
- Desarrollo local: `http://localhost:3000/api`
- Archivos estáticos / multimedia: `http://localhost:3000/uploads/plants/<nombre_archivo>`

### 1.2. Cabeceras
- Contenido JSON: `Content-Type: application/json`
- Rutas protegidas: `Authorization: Bearer <token_jwt>`
- Subida de fotografías: `Content-Type: multipart/form-data`

### 1.3. Formato Estándar de Respuestas

#### Respuesta Exitosa (`200 OK`, `201 Created`):
```json
{
  "ok": true,
  "message": "Descripción de la operación exitosa",
  "data": { ... }
}
```

#### Respuesta de Error (`400 Bad Request`, `401 Unauthorized`, `404 Not Found`, `409 Conflict`, `500 Internal Error`):
```json
{
  "ok": false,
  "error": {
    "code": "CODIGO_DE_ERROR",
    "message": "Mensaje legible para el usuario",
    "details": {
      "campo_especifico": "Motivo del error de validación"
    }
  }
}
```

---

## 2. Endpoints del Sistema

### 2.1. Verificación del Servicio (Healthcheck)
Permite a QA y al frontend validar la disponibilidad del backend y la conexión con la base de datos SQLite.

- **Método:** `GET`
- **Ruta:** `/health`
- **Autenticación:** No requerida
- **Respuesta `200 OK`:**
  ```json
  {
    "status": "ok",
    "service": "kawsapacha-backend",
    "db": "connected",
    "timestamp": "2026-11-04T00:18:06.841Z"
  }
  ```

---

### 2.2. Módulo de Autenticación (`/auth`)

#### `POST /auth/register` — Registrar nuevo usuario
- **Autenticación:** No requerida
- **Body:**
  ```json
  {
    "name": "Ronny Veloz",
    "email": "ronny@kawsapacha.ec",
    "password": "Password123"
  }
  ```
- **Reglas de validación:**
  - `name`: al menos 2 caracteres.
  - `email`: formato válido de correo electrónico.
  - `password`: mínimo 8 caracteres, al menos una letra y un dígito.
- **Respuesta `201 Created`:**
  ```json
  {
    "ok": true,
    "message": "Usuario registrado exitosamente.",
    "data": {
      "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "user": {
        "id": "cm31abcd...",
        "name": "Ronny Veloz",
        "email": "ronny@kawsapacha.ec",
        "role": "PARTICIPANTE"
      }
    }
  }
  ```
- **Errores comunes:**
  - `400 VALIDATION_ERROR`: Datos no cumplen las restricciones mínimas.
  - `409 EMAIL_IN_USE`: Ya existe una cuenta registrada con dicho correo.

#### `POST /auth/login` — Iniciar sesión
- **Autenticación:** No requerida
- **Body:**
  ```json
  {
    "email": "ronny@kawsapacha.ec",
    "password": "Password123"
  }
  ```
- **Respuesta `200 OK`:**
  ```json
  {
    "ok": true,
    "message": "Sesión iniciada correctamente.",
    "data": {
      "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "user": {
        "id": "cm31abcd...",
        "name": "Ronny Veloz",
        "email": "ronny@kawsapacha.ec",
        "role": "PARTICIPANTE"
      }
    }
  }
  ```
- **Errores comunes:**
  - `401 INVALID_CREDENTIALS`: "Correo o contraseña incorrectos."

#### `GET /auth/me` — Consultar perfil en sesión
- **Autenticación:** Requerida (`Bearer <token>`)
- **Respuesta `200 OK`:**
  ```json
  {
    "ok": true,
    "message": "Usuario autenticado.",
    "data": {
      "user": {
        "id": "cm31abcd...",
        "name": "Ronny Veloz",
        "email": "ronny@kawsapacha.ec",
        "role": "PARTICIPANTE"
      }
    }
  }
  ```

---

### 2.3. Módulo de Comunidades (`/communities`)

#### `GET /communities` — Listar comunidades
- **Autenticación:** Requerida
- **Respuesta `200 OK`:**
  ```json
  {
    "ok": true,
    "message": "Listado de comunidades.",
    "data": {
      "communities": [
        {
          "id": "cm31com1...",
          "name": "Comunidad Yavirac",
          "responsible": "Mama Rosa",
          "location": "Pichincha",
          "description": "Espacio comunitario para el rescate de plantas medicinales andinas.",
          "createdAt": "2026-11-04T00:00:00.000Z",
          "_count": {
            "members": 1,
            "gardens": 1
          }
        }
      ]
    }
  }
  ```

#### `POST /communities` — Crear nueva comunidad
- **Autenticación:** Requerida
- **Body:**
  ```json
  {
    "name": "Comunidad Yavirac",
    "responsible": "Mama Rosa",
    "location": "Pichincha",
    "description": "Espacio comunitario para el rescate de plantas medicinales andinas."
  }
  ```
- **Respuesta `201 Created`:**
  ```json
  {
    "ok": true,
    "message": "Comunidad creada exitosamente.",
    "data": {
      "community": {
        "id": "cm31com1...",
        "name": "Comunidad Yavirac",
        "responsible": "Mama Rosa",
        "location": "Pichincha",
        "description": "Espacio comunitario...",
        "creatorId": "cm31user...",
        "createdAt": "2026-11-04T00:00:00.000Z"
      }
    }
  }
  ```

#### `GET /communities/:id` — Detalle de comunidad
- **Autenticación:** Requerida
- **Respuesta `200 OK`:** Retorna la comunidad junto con sus integrantes y sus huertos vinculados.

---

### 2.4. Módulo de Huertos Reales (`/gardens`)

#### `GET /gardens` — Listar huertos reales
- **Autenticación:** Requerida
- **Parámetros Query:** `communityId` (opcional)
- **Respuesta `200 OK`:**
  ```json
  {
    "ok": true,
    "message": "Listado de huertos.",
    "data": {
      "gardens": [
        {
          "id": "cm31gar1...",
          "name": "Huerto Kawsapacha Central",
          "kind": "ground",
          "areaM2": 45.5,
          "province": "Pichincha",
          "provinceCode": "17",
          "canton": "Quito",
          "parish": "Centro Histórico",
          "latitude": -0.2201,
          "longitude": -78.5123,
          "irrigationAvailability": "available",
          "soilType": "loam",
          "community": { "id": "cm31com1...", "name": "Comunidad Yavirac" }
        }
      ]
    }
  }
  ```

#### `POST /gardens` — Registrar huerto real
- **Autenticación:** Requerida
- **Body:**
  ```json
  {
    "name": "Huerto Kawsapacha Central",
    "kind": "ground",
    "areaM2": 45.5,
    "province": "Pichincha",
    "provinceCode": "17",
    "canton": "Quito",
    "cantonCode": "1701",
    "parish": "Centro Histórico",
    "parishCode": "170101",
    "reference": "Junto al convento de San Francisco",
    "coordinates": { "latitude": -0.2201, "longitude": -78.5123 },
    "irrigationAvailability": "available",
    "soilType": "loam",
    "communityId": "cm31com1..."
  }
  ```
- **Respuesta `201 Created`:**
  ```json
  {
    "ok": true,
    "message": "Huerto registrado exitosamente.",
    "data": { "garden": { ... } }
  }
  ```

#### `GET /gardens/:id` — Detalle del huerto
- **Autenticación:** Requerida
- **Respuesta `200 OK`:** Retorna el huerto con sus plantas activas en el huerto virtual ordenadas por parcela (`plotIndex` del 0 al 5).

---

### 2.5. Módulo de Catálogo Medicinal (`/catalog`)

#### `GET /catalog` — Explorar especies medicinales
- **Autenticación:** No requerida (público para explorar)
- **Parámetros Query:** `q` (búsqueda por nombre común o científico)
- **Respuesta `200 OK`:**
  ```json
  {
    "ok": true,
    "message": "Catálogo medicinal.",
    "data": {
      "species": [
        {
          "id": "Romero",
          "name": "Romero",
          "latinName": "Salvia rosmarinus",
          "icon": "🌿",
          "description": "Arbusto aromático mediterráneo...",
          "medicinalProperties": "Tradicionalmente usado para mejorar la circulación...",
          "preparation": "Infusión: 1 cucharadita de hojas secas...",
          "contraindications": "Evitar en dosis altas durante el embarazo..."
        }
      ]
    }
  }
  ```

#### `GET /catalog/:id` — Ficha botánica de especie
- **Autenticación:** No requerida
- **Respuesta `200 OK`:** Ficha completa de la especie seleccionada.

---

### 2.6. Módulo de Huerto Virtual 2D y Pasaporte Vivo (`/gardens/:gardenId/plants` y `/plants/:id/passport`)

#### `GET /gardens/:gardenId/plants` — Consultar las 6 parcelas del huerto
- **Autenticación:** Requerida
- **Respuesta `200 OK`:**
  ```json
  {
    "ok": true,
    "message": "Plantas del huerto virtual.",
    "data": {
      "plants": [
        {
          "id": "cm31pla1...",
          "plotIndex": 0,
          "speciesId": "Romero",
          "customName": "Romero del Abuelo",
          "photoUrl": "/uploads/plants/plant-1730680000-abcd.jpg",
          "plantingDate": "2026-11-04T00:00:00.000Z",
          "species": {
            "name": "Romero",
            "latinName": "Salvia rosmarinus",
            "icon": "🌿"
          }
        }
      ]
    }
  }
  ```

#### `POST /gardens/:gardenId/plants` — Sembrar planta en parcela con fotografía real
- **Autenticación:** Requerida
- **Content-Type:** `multipart/form-data`
- **Campos del Formulario:**
  - `picture`: Archivo binario de la imagen (JPG, PNG o WebP, máximo 3 MB). **Obligatorio**.
  - `speciesId`: Identificador o nombre de la especie del catálogo (ej. `"Romero"`). **Obligatorio**.
  - `plotIndex`: Número entero de parcela del 0 al 5 (`0`, `1`, `2`, `3`, `4`, `5`). **Obligatorio**.
  - `customName`: Nombre personalizado o apodo (opcional).
  - `notes`: Notas de siembra o bitácora inicial (opcional).
- **Respuesta `201 Created`:**
  ```json
  {
    "ok": true,
    "message": "Planta registrada en el huerto virtual.",
    "data": {
      "plant": {
        "id": "cm31pla1...",
        "realGardenId": "cm31gar1...",
        "speciesId": "Romero",
        "plotIndex": 0,
        "customName": "Romero del Abuelo",
        "photoUrl": "/uploads/plants/plant-1730680000-abcd.jpg",
        "photoMime": "image/jpeg",
        "photoSize": 1542000,
        "plantingDate": "2026-11-04T00:00:00.000Z",
        "notes": "Sembrada en luna creciente",
        "species": { "name": "Romero", "latinName": "Salvia rosmarinus", "icon": "🌿" }
      }
    }
  }
  ```
- **Errores específicos:**
  - `400 MISSING_PHOTO`: No se adjuntó el archivo de imagen.
  - `400 INVALID_FILE_TYPE`: Tipo de archivo no permitido (solo JPG, PNG, WebP).
  - `400 FILE_TOO_LARGE`: La imagen excede el límite de 3 MB.
  - `400 INVALID_PLOT`: El índice de parcela no está entre 0 y 5.
  - `409 PLOT_OCCUPIED`: La parcela solicitada ya está ocupada por otra planta.

#### `GET /plants/:id/passport` — Pasaporte Vivo completo
- **Autenticación:** Requerida
- **Respuesta `200 OK`:**
  ```json
  {
    "ok": true,
    "message": "Pasaporte Vivo de la planta.",
    "data": {
      "passport": {
        "id": "cm31pla1...",
        "plotIndex": 0,
        "customName": "Romero del Abuelo",
        "photoUrl": "/uploads/plants/plant-1730680000-abcd.jpg",
        "plantingDate": "2026-11-04T00:00:00.000Z",
        "notes": "Sembrada en luna creciente",
        "species": {
          "name": "Romero",
          "latinName": "Salvia rosmarinus",
          "icon": "🌿",
          "medicinalProperties": "...",
          "preparation": "...",
          "contraindications": "..."
        },
        "realGarden": {
          "id": "cm31gar1...",
          "name": "Huerto Kawsapacha Central",
          "province": "Pichincha",
          "canton": "Quito",
          "parish": "Centro Histórico",
          "latitude": -0.2201,
          "longitude": -78.5123
        },
        "registeredBy": {
          "id": "cm31user...",
          "name": "Ronny Veloz"
        }
      }
    }
  }
  ```



---

### 2.7. Ecosistema Comunitario Completo (Rama `feature/comunidades-foro-experiencias`)

> Todos los endpoints requieren JWT (`Authorization: Bearer <token>`). Los endpoints bajo `/communities/:id/...` validan pertenencia activa (`CommunityMember.status = 'ACCEPTED'`) o rol `ADMIN_MSP`/`ADMIN_TECNICO` para evitar IDOR.

#### Foro comunitario y moderación (`/communities/:id/forum` y `/admin/msp/forum-reports`)
- `GET /communities/:id/forum/threads?q=&category=&status=&page=&limit=` — Lista hilos con búsqueda, filtros, contador real de respuestas y reglas de participación C-11.
- `POST /communities/:id/forum/threads` — Crea hilo con validación server-side, sanitización XSS y límite anti-spam.
- `GET /communities/:id/forum/threads/:threadId` — Detalle del hilo y respuestas paginadas.
- `PATCH /communities/:id/forum/threads/:threadId` — Edición por el autor (solo si estado `OPEN`).
- `PATCH /communities/:id/forum/threads/:threadId/moderate` — Cambio de estado (`OPEN | CLOSED | HIDDEN`) por `RESPONSABLE` o `ADMIN_MSP` con motivo auditado (`AuditLog`) y notificación real.
- `DELETE /communities/:id/forum/threads/:threadId` — Eliminación lógica por autor o moderador.
- `POST /communities/:id/forum/threads/:threadId/replies` — Responder (bloqueado si el hilo está `CLOSED`; notifica al autor).
- `PATCH /communities/:id/forum/replies/:replyId` y `DELETE /communities/:id/forum/replies/:replyId`.
- `POST /communities/:id/forum/reports` — Reportar hilo o respuesta con motivo.
- `GET /communities/:id/forum/reports` y `POST /communities/:id/forum/reports/:reportId/resolve` — Moderación local (`RESOLVED_HIDDEN | DISMISSED | ESCALATED_MSP`).
- `GET /admin/msp/forum-reports` y `POST /admin/msp/forum-reports/:reportId/resolve` — Bandeja institucional `ADMIN_MSP`.

#### Experiencias del huerto (`/communities/:id/experiences`)
- `GET /communities/:id/experiences?q=&category=&page=&limit=` — Lista galería de experiencias.
- `POST /communities/:id/experiences` — Multipart (`photos`, máx. 4 archivos JPG/PNG/WebP de hasta 4 MB validados por magic bytes). **No otorga Semillas de vida ni modifica `RewardLedger`.**
- `GET /communities/:id/experiences/:expId`, `PATCH`, `DELETE` (borrado lógico).
- `GET /communities/:id/experiences/:expId/photos/:photoId` — Entrega binaria autorizada (almacenadas en `private_media/experiences/`, nunca accesibles por URL pública directa).

#### Eventos, talleres y mingas (`/communities/:id/events`)
- `GET /communities/:id/events?scope=&status=&province=&includePast=` — Agenda unificada de eventos locales (`CommunityEvent`) y eventos oficiales MSP (`MspInstitutionalEvent`).
- `POST /communities/:id/events`, `PATCH /:eventId`, `POST /:eventId/cancel` — Gestión local exclusiva de `RESPONSABLE` (notifica a integrantes).
- `POST /communities/:id/events/:eventId/interest` — Registro/retiro de participación de integrantes.

#### Aprender juntos: saberes y recursos (`/communities/:id/knowledge` y `/admin/msp/knowledge-proposals`)
- `GET /communities/:id/knowledge?q=&category=&reviewStatus=` — Saberes comunitarios + recursos publicados de `MspEducationalResource` + aviso educativo obligatorio.
- `POST /communities/:id/knowledge` — Propuesta con fuente obligatoria (`TRADITIONAL_TESTIMONY` o `COMMUNITY_PROPOSAL`; el cliente nunca puede marcar `MSP_VALIDATED`).
- `PATCH` / `DELETE` por autor/moderador.
- `GET /admin/msp/knowledge-proposals` y `POST /admin/msp/knowledge-proposals/:knowledgeId/review` — Validación, solicitud de correcciones o rechazo por `ADMIN_MSP` con `AuditLog` y `Notification`.

#### Muro de novedades, directorio y huertos compartidos
- `GET /communities/:id/feed?type=&page=&limit=` — Muro persistente agregando foro, experiencias, eventos locales/MSP y saberes.
- `GET /communities/directory?q=&province=&type=&page=&limit=` — Directorio real «Nuestras comunidades» sin exposición de datos privados.
- `GET /communities/:id/shared-gardens` — Huertos reales autorizados de la comunidad.

#### Ranking nacional/provincial (`/communities/ranking`)
- `GET /communities/ranking?scope=national|province&province=&mode=total|normalized&communityId=` — Agregación 100% en servidor desde `RewardLedger` (restando reversiones) + `GardenActivity` + `Community` (`status = 'APPROVED'`), desempates deterministas y versión de regla `c01-v1-propuesta`.

#### Perfiles de integrantes y talentos certificados
- `GET /communities/:id/members/:userId/profile` — Ficha de integrante reutilizando `rewards.service.ts` (nivel, puntos, insignias), distinguiendo rol global, rol comunitario y nivel; oculta email en vista de terceros (privacidad C-04).
- `POST /communities/:id/talents` — Declarar talento (`DECLARED`) o solicitar certificación (`PENDING_REVIEW`) con evidencia privada (JPG/PNG/WebP/PDF hasta 5 MB).
- `GET /communities/:id/talents/:talentId/evidence` — Descarga autorizada solo para titular o `ADMIN_MSP`.
- `GET /admin/msp/talents` y `POST /admin/msp/talents/:talentId/review` — Certificación (`CERTIFIED`), rechazo (`REJECTED`) o revocación (`REVOKED`) exclusiva de `ADMIN_MSP` con historial verificable en `MemberTalentHistory`, `AuditLog` y `Notification`.
