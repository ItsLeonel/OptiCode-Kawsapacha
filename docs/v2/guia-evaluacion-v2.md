# Guía de revisión externa — Kawsapacha V2 (OptiCode)

Proyecto académico de Calidad de Software, EPN. Rama a revisar: `main`. Actualización: 28/12/2026.

## 1. Acceso a la entrega

| Recurso | Enlace |
| --- | --- |
| Aplicación desplegada | [Kawsapacha V2 (Railway)](https://harmonious-trust-production-c46a5bad.up.railway.app/) |
| Salud de la API | [/api/health](https://harmonious-trust-production-c46a5bad.up.railway.app/api/health) |
| Código fuente activo | [Repositorio público](https://github.com/ItsLeonel/OptiCode-Kawsapacha) · `backend/`, `frontend/` |
| Paquete de código congelado | [codigo-v2/](../../codigo-v2/README.md), commit de publicación `5b738ba` |
| Informe académico | [Proyecto-Version2-OptiCode.docx](../informe/Proyecto-Version2-OptiCode.docx) |
| Video de demostración | [Video V2 en SharePoint](https://epnecuador-my.sharepoint.com/:v:/r/personal/dylan_maldonado_epn_edu_ec/_layouts/15/stream.aspx?id=%2Fpersonal%2Fdylan%5Fmaldonado%5Fepn%5Fedu%5Fec%2FDocuments%2FProyecto%20Calidad%202026B%2FOpticode%2DKawsapachaV2%2Emp4&share=cQq%5F1Qr3%5FfBJRLHrB%5FWceyHUEgUD2bHgROzQ9oXKm%5FUnTe9NRA) (sujeto a permisos institucionales) |
| Documentación técnica | [Índice de V2](README.md) |
| Calidad y pruebas | [Resultados de pruebas](casos-prueba-y-resultados-v2.md) · [Evidencia de carga y ciclo agrícola](../casos-prueba/evidencias/qa-cierre-v2-2026-12-21/README.md) |

Se comprobó el 28/12/2026 a las 10:14 (Ecuador) que la bienvenida HTTPS carga, y que `/api/health` devuelve `status: "ok"`, `db: "connected"` y `storage: "accessible"`. La disponibilidad posterior depende del servicio de Railway.

## 2. Roles y datos de evaluación

| Rol | Cómo acceder | Qué revisar |
| --- | --- | --- |
| Visitante | «Descubrir Kawsapacha», sin cuenta | Interfaz, catálogo y experiencia de visitante |
| Usuario comunitario | Crear cuenta con datos ficticios y aceptar los tres consentimientos | Crear comunidad/huerto, sembrar, bitácora, horas/retos, foro, bodega, mapa |
| Responsable / Participante | Crear una comunidad o aceptar invitación con otra cuenta de prueba | Permisos diferentes, gestión de bodega y actividades |
| Administrador MSP | Solicitar al equipo una cuenta temporal de evaluación por canal privado | Aprobar/rechazar huertos, validar motivo, administrar catálogo, moderar |
| Administrador técnico | Solicitar al equipo acceso de evaluación si es imprescindible; preferir instalación local | Crear cuentas MSP, gestionar usuarios, consultar auditoría |

**No utilizar datos personales reales, ni eliminar datos existentes del despliegue.** Para modificar especies o decisiones institucionales, usar una instalación local aislada o acordar datos específicos de prueba con OptiCode. Las cuentas demo de la guía [Credenciales y BD](../CREDENCIALES-Y-ACTUALIZACION-BD.md) son exclusivamente para desarrollo local. El despliegue público no siembra esas cuentas; no se publican contraseñas reales de administración.

## 3. Recorrido de evaluación sugerido

1. Abrir el dominio HTTPS y comprobar el registro (consentimientos, campos inválidos y mensajes de error).
2. Explorar como visitante y crear una cuenta ficticia. Crear un huerto y registrar siembra y actividades (baño, cuidados, cosecha y poscosecha).
3. Verificar gamificación: horas, conteos, retos y actualización de progreso; probar validación de fechas y horas.
4. Comprobar comunidad, foro, ranking, bodega y distinción de permisos entre responsable y participante.
5. En un entorno de prueba con MSP: crear dos huertos, aprobar uno, rechazar otro con motivo y verificar que solo el aprobado se publica en el mapa. Comprobar notificación y restricciones de permisos.
6. En el mismo entorno de prueba: crear una ficha de especie, editarla, intentar duplicar el nombre científico y retirar la ficha; comprobar que persiste el histórico y no aparece para nuevas siembras.
7. Comprobar responsive y registrar dispositivo, navegador, pasos, resultado esperado/obtenido y evidencia. La verificación pública de cámara, táctil y demás dispositivos físicos se registra aparte.

## 4. Alternativa de instalación local

Si Railway no responde o se requiere una base aislada, seguir el [README principal](../../README.md). En terminal:

```bash
git clone https://github.com/ItsLeonel/OptiCode-Kawsapacha.git
cd OptiCode-Kawsapacha
git switch main
```

Backend (terminal 1): `cd backend`, `npm ci`, copiar `.env.example` a `.env` y configurar un JWT_SECRET único; ejecutar `npx prisma generate`, `npx prisma migrate deploy`, `npm run prisma:seed`, `npm run dev`. Frontend (terminal 2, desde raíz): `cd frontend`, `npm ci`, `npm run dev`. Abrir [localhost:5173](http://localhost:5173/) y [localhost:3000/api/health](http://localhost:3000/api/health). En PowerShell usar `Copy-Item .env.example .env`. No subir el archivo .env ni bases locales.

## 5. Alcance de cierre

- [PR #86](https://github.com/ItsLeonel/OptiCode-Kawsapacha/pull/86): aprobación/rechazo de huertos, gestión del catálogo, validaciones y QA. Integrado en main; CI backend, frontend, Docker y regresión crítica exitosos.
- [PR #87](https://github.com/ItsLeonel/OptiCode-Kawsapacha/pull/87): publicación HTTPS en Railway y prueba automatizada de persistencia.
- Los siete escenarios E2E que habían fallado quedaron corregidos según la evidencia CI. No se confunden estas pruebas y las de carga local con cobertura manual completa de dispositivos físicos.
- El informe académico está en el repositorio; esta guía y la documentación Markdown de V2 consolidan las correcciones y el enlace verificado para la revisión externa.
