# Evidencias de cierre V2: ciclo agrícola y carga

Fecha: 21 de diciembre de 2026 (hora Ecuador). Versión probada: `c939a0bc9ff17e285e181a99e1fb969d6cdd5b49`.

## Ciclo agrícola

- [Frontend](ciclo-agricola-unit.log): 13 pruebas aprobadas en 1,3 s, de cuatro archivos Playwright Test. Incluyen cronología, requisito de una cosecha auténtica, datos obligatorios del lote, anulación, registro del visitante y cambios de etapa únicamente con evidencia.
- [Backend](ciclo-agricola-backend.log): 20 pruebas aprobadas en 2,30 s (Node.js/SQLite temporal). Incluyen cosecha/almacén, anulación transaccional, baño, horas, fase lunar, reversión MSP y validación de la secuencia de poscosecha.
- La [matriz de alcance](ciclo-agricola-matriz.md) traza cada escenario. Estas pruebas verifican reglas automatizadas, no equivalen a aprobar los 15 casos de la [matriz manual](../../ciclo-agricola-v2-manual.md) en todos los dispositivos.

## Carga básica de lectura

API Express, Node.js 24.24.0 y SQLite temporal, Linux. Se usaron 40 usuarios sintéticos, 40 comunidades aprobadas, 120 huertos aprobados y 30 fichas de catálogo. Las rutas GET de catálogo, mapa (límite 200) y ranking (una sesión de prueba autenticada) se alternaron con 100 ms de pausa después de cada solicitud. Los tres niveles duraron aproximadamente 10 s cada uno.

| Usuarios simulados | Solicitudes | Solicitudes/s | p95 total (ms) | Errores |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 94 | 9,33 | 10,09 | 0 |
| 10 | 948 | 93,86 | 11,94 | 0 |
| 25 | 2343 | 231,98 | 13,94 | 0 |

Total: **3385 solicitudes, sin errores**. Por ruta, el p95 máximo fue **15,62 ms** (mapa, 25 usuarios). Los tres niveles cumplieron el criterio exploratorio: p95 ≤ 500 ms y errores ≤ 1 % por ruta. No se midieron escrituras, tráfico sostenido, capacidad máxima ni latencia en el enlace de producción.

### Reproducción

1. Preparar un SQLite nuevo en un directorio local de pruebas (/tmp/kawsapacha-qa-*/load.sqlite), con rutas de medios temporales. Desde backend/, ejecutar `npm ci`, `npx prisma generate`, `npx prisma migrate deploy`, `NODE_ENV=production npm run prisma:seed` y `npm run build`.
2. Configurar `DATABASE_URL` apuntando al SQLite temporal y `QA_TEST_PASSWORD` a una contraseña aleatoria de 20–72 caracteres alfanuméricos. Desde backend/, ejecutar [preparar-datos-carga-v2.cjs](preparar-datos-carga-v2.cjs) para cargar los datos sintéticos.
3. Levantar la API con `PORT=43271`, un `JWT_SECRET` exclusivo de prueba y las rutas de medios temporales. Iniciar sesión en la API con `qa-carga-0@example.test` y la contraseña sintética. Guardar el token de esa sesión en `QA_LOAD_TOKEN`, sin subirlo al repositorio.
4. Ejecutar el [script de carga](carga-v2.cjs) con Node.js. Opcionalmente, fijar `QA_SHA` al commit local. El script solo acepta loopback y guarda métricas en JSON.

[Salida original en JSON, con percentiles y desglose por ruta](carga-v2-resultados.json).
