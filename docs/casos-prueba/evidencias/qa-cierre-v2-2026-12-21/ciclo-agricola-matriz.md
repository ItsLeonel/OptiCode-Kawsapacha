# Evidencia técnica del ciclo agrícola V2

**Versión:** `c939a0bc9ff17e285e181a99e1fb969d6cdd5b49`.  
**Fecha:** 21 de diciembre de 2026, Ecuador.  
**Entorno:** Linux, Node.js 24.24.0, Playwright Test 1.64.1, API Express de prueba y SQLite temporal. No se probaron ni modificaron datos productivos.

| Ejecución | Resultado |
|---|---:|
| Playwright unitario, cuatro archivos | 13 aprobadas, 0 fallidas (1,3 s) |
| Node Test Runner, tres archivos | 20 aprobadas, 0 fallidas (2,30 s; incluye la prueba agrupadora) |

Los conteos incluyen algunos tests de soporte que no corresponden solo al ciclo agrícola. No representan 33 casos manuales aprobados.

## Matriz de evidencia automatizada

| Caso | Resultado automatizado y alcance |
|---|---|
| CP-AG-01 | No verificado por suite unitaria: requiere registrar siembra en la interfaz y comprobar persistencia del método. |
| CP-AG-02 | No verificado por suite unitaria: preparación, fecha y autor en la interfaz. |
| CP-AG-03 | Parcial: se verificaron tipos y puntos nulos. No equivale a observar los dos registros en pantalla. |
| CP-AG-04 | Parcial: tipo y puntos nulos; no acredita el contenido impreso. |
| CP-AG-05 | Parcial: servicio de cosecha y flujo de inventario aprobados; no acredita selección de flores sin peso en UI. |
| CP-AG-06 | Aprobado en dominio/API: se bloquea poscosecha sin cosecha previa y en parcela incorrecta. |
| CP-AG-07 | Aprobado en dominio/API: limpieza y secado a la sombra en orden; 12 días documentados en la prueba unitaria. |
| CP-AG-08 | Aprobado en dominio/API: no se permite fin antes del inicio ni alterar el orden. |
| CP-AG-09 | Aprobado en dominio/API: caducidad ausente o inválida rechazada, etiqueta válida aceptada. |
| CP-AG-10 | Parcial: cinco etapas persistidas en SQLite; falta validar su presentación/persistencia tras recargar UI si no hay E2E. |
| CP-AG-11 | Parcial: el dominio recalcula el paso siguiente tras anular y conserva historial; API de anulación transaccional aprobada. No acredita recorrido UI. |
| CP-AG-12 | No ejecutada entre dos equipos reales. |
| CP-AG-13 | No ejecutada de extremo a extremo en teléfono físico y PC en esta ronda. |
| CP-AG-14 | Parcial: se probó que el modelo visual cambia a brote solo con evidencia nueva, no por regar; falta comparar el render en navegador. |
| CP-AG-15 | Parcial: API verificó revisión MSP, restricciones, motivo, auditoría y notificación; no se ensayó el recorrido completo de fotos de una comunidad ajena en esta ronda. |

## Reproducción

Desde `frontend/`:
```bash
npm run test:unit -- tests/ciclo-agricola-poscosecha.unit.spec.ts tests/poscosecha-visitante.unit.spec.ts tests/espejo-digital-v2.unit.spec.ts tests/v2-quality-and-features.unit.spec.ts
```

Desde `backend/`, con `npm ci` y `npm run build` ejecutados:
```bash
node --test tests/harvest-application.test.cjs tests/activity-void-application.test.cjs tests/v2-features-and-quality.test.cjs
```
