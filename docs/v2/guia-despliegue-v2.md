# Guía de Despliegue Reproducible — Kawsapacha V2

**Responsables:** Santiago Guamán (`TonyTiago`) · Leonel Morales (`ItsLeonel`)  
**Objetivo:** publicar la Versión 2 en un enlace HTTPS accesible desde **computador de escritorio, laptop, tableta y celular** (Chrome, Edge, Firefox y Safari móvil).

## 1. Arquitectura de despliegue

```text
Navegador (Desktop / Laptop / Tableta / Celular)
    → Caddy (:80 / :443, HTTPS automático)
        ├─ /api/*      → api:3000 (Express + Prisma + SQLite)
        ├─ /uploads/*  → api:3000 (archivos endurecidos: nosniff, CSP none)
        └─ /*          → /srv (SPA React compilada)
    → Volúmenes persistentes: sqlite_data, uploads_data, caddy_data, caddy_config
```

## 2. Despliegue con Docker Compose

### Requisitos en el servidor
- Docker Engine y Compose v2.
- Dominio o subdominio con registro DNS `A`/`AAAA` apuntando al servidor (para HTTPS automático con Caddy).
- Puertos TCP `80` y `443` abiertos (y UDP `443` opcional para HTTP/3). No exponer el puerto `3000`.

### Variables de entorno (`.env` en la raíz)
Partir de `deploy/.env.compose.example` y definir:

```env
SITE_ADDRESS=tu-dominio.ec
PUBLIC_ORIGIN=https://tu-dominio.ec
JWT_SECRET=<cadena_aleatoria_segura_de_al_menos_48_caracteres>
JWT_EXPIRES_IN=7d
NODE_ENV=production
ALLOW_LAN_CORS=false
AUTH_RATE_LIMIT_MAX=40
```

> En `NODE_ENV=production`, el backend **solo permite CORS desde `PUBLIC_ORIGIN`** (salvo que `ALLOW_LAN_CORS=true`).

### Comandos de arranque

```bash
docker compose config -q
docker compose up --build -d
curl --fail https://tu-dominio.ec/api/health
```

Una respuesta saludable devuelve:

```json
{
  "status": "ok",
  "service": "kawsapacha-backend",
  "db": "connected",
  "storage": "accessible",
  "uptimeSeconds": 12,
  "timestamp": "..."
}
```

### Migraciones y datos iniciales
El contenedor aplica automáticamente las migraciones aditivas al iniciar (`npx prisma migrate deploy`), conservando el volumen `sqlite_data`. En una instalación nueva, cargar el catálogo de 30 especies y las 7 definiciones de misiones/retos:

```bash
docker compose exec api npm run prisma:seed
```

### Respaldo coordinado
Nunca ejecutar `docker compose down -v` en un entorno con datos reales. Para respaldar:
1. Detener escrituras brevemente o usar copia consistente de SQLite (`.backup`).
2. Respaldar simultáneamente los volúmenes `sqlite_data` y `uploads_data` (incluyendo `private_media/`).
3. Verificar el respaldo en solo lectura con:
   ```bash
   node tools/verify-local-snapshot.cjs --db <copia.db> --uploads <copia_uploads> --hash-photos
   ```

## 3. Checklist de verificación multidispositivo antes de la entrega
- [ ] Enlace público HTTPS válido (sin advertencia de certificado).
- [ ] `GET /api/health` responde `status: "ok"`, `db: "connected"`, `storage: "accessible"`.
- [ ] Registro de usuario: valida los 3 consentimientos, abre cada modal legal y permite iniciar sesión.
- [ ] Modal «Fuentes de información» accesible y legible en PC, tableta y celular.
- [ ] Mapa del Ecuador con los huertos carga y filtra por región/provincia/modalidad sin desbordamiento.
- [ ] Comunidad: foro (hilo/respuesta/reporte/moderación), ranking con selector de 24 provincias, bodega con 5 categorías y permisos `PARTICIPANTE` vs `RESPONSABLE`.
- [ ] Huerto virtual Phaser: renderiza región, modalidad, cercas y plantas sembradas.
- [ ] Bitácora: registrar `plant_bath` con horas trabajadas y orientación lunar; comprobar métricas y retos en «Mi Camino Verde».
- [ ] Captura con cámara desde teléfono real sobre HTTPS.
- [ ] Pruebas visuales en: **Escritorio (1440 px)**, **Laptop (1366 px)**, **Tableta (768 px)** y **Celular (360–390 px)**.

## 4. Empaquetado final de carpetas V2 en GitHub (al cierre del release)
Durante el desarrollo se mantienen `backend/` y `frontend/` en la raíz para no romper `compose.yaml`, `deploy/` ni `.github/workflows/`. Si al cerrar la entrega se requiere mostrar explícitamente una carpeta `codigo-v2/` junto a `docs/v2/`:
1. Crear la etiqueta histórica de la V1: `git tag -a v1.0.0 1c9019b -m "Kawsapacha V1"`.
2. Mover `backend/` y `frontend/` dentro de `codigo-v2/` (o mantener copia congelada V1 en `codigo-v1/` y V2 en `codigo-v2/`) **actualizando en el mismo commit** las rutas de:
   - `compose.yaml` y `deploy/*.Dockerfile`
   - `.github/workflows/*.yml`
   - `tools/check-frontend-architecture.cjs`, `tools/check-legacy-facades.cjs`, `tools/audit-assets.cjs`, `tools/maintainability-report.cjs`
3. Ejecutar nuevamente las validaciones estáticas y `docker compose config -q` antes de hacer push.
