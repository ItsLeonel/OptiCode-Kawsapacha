# Kawsapacha V2 · Paquete de código

Copia congelada del código y la configuración desplegados en Railway: [commit `5b738ba`](https://github.com/ItsLeonel/OptiCode-Kawsapacha/commit/5b738bab7a1047d2e8149bba0410a56238ef2140). [Abrir la aplicación](https://harmonious-trust-production-c46a5bad.up.railway.app/).

- `backend/`: API, migraciones, datos iniciales y pruebas.
- `frontend/`: aplicación, recursos gráficos y pruebas.
- `deploy/`, `compose.yaml`, `railway.json`: configuración de arranque y despliegue.
- `tools/`: validadores de arquitectura y otras utilidades.

No incluye credenciales, dependencias instaladas, compilaciones, SQLite local ni fotos de usuarios. Las migraciones y el *seed* se incluyen para partir de una base nueva.

## Ejecutar localmente

Usa Node.js 22.12 o superior. Abre dos terminales desde `codigo-v2/`.

**Terminal 1 (backend):**

```bash
cd backend
npm ci
cp .env.example .env
# Edita .env y asigna un JWT_SECRET aleatorio y único.
npx prisma generate
npx prisma migrate deploy
npm run prisma:seed
npm run dev
```

En PowerShell, usa `Copy-Item .env.example .env` en lugar de `cp`. La API se comprueba en [localhost:3000/api/health](http://localhost:3000/api/health).

**Terminal 2 (frontend):**

```bash
cd frontend
npm ci
npm run dev
```

Abre [localhost:5173](http://localhost:5173/). Para Docker Compose o Railway, consulta la [guía de despliegue](../docs/v2/guia-despliegue-v2.md) y [la configuración de Railway](deploy/railway/README.md).

La copia de entrega no sustituye las carpetas activas en la raíz. GitHub Actions y Railway siguen usando el código de la raíz del repositorio.
