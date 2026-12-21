# Publicar Kawsapacha V2 en Railway

Este perfil usa un solo contenedor para React y Express, y un volumen para
SQLite y los medios públicos/privados. No sustituye ni modifica Docker Compose.
El proveedor termina HTTPS; no se requiere comprar un dominio.

1. Crear un **servicio de prueba** desde el repositorio y seleccionar la rama
   aprobada. Usar el directorio raíz y la configuración `railway.json`.
2. Crear y montar un volumen en **`/data`** antes del primer arranque. Para una
   evaluación, comenzar con la base vacía; no subir el SQLite ni las fotos locales.
3. En **Networking → Public Networking**, generar el dominio HTTPS para el
   puerto **8080**. Configurar `CORS_ORIGIN` con ese origen exacto si no se
   inyecta `RAILWAY_PUBLIC_DOMAIN`.
4. Guardar `JWT_SECRET` como secreto (al menos 48 caracteres aleatorios, por
   ejemplo 48 bytes aleatorios codificados en hexadecimal).
5. Para el primer administrador técnico, establecer los secretos
   `KAWSAPACHA_ADMIN_EMAIL` y `KAWSAPACHA_ADMIN_PASSWORD` (20–72 bytes con
   letras y números). Quitarlos después del primer acceso. El aprovisionamiento
   no cambia los permisos de cuentas existentes. El técnico puede crear una
   cuenta MSP de prueba desde el panel administrativo.
6. Verificar la página inicial y `/api/health` desde fuera de la red local;
   probar inicio de sesión, catálogo y una foto de prueba. Reiniciar el
   contenedor **sin borrar el volumen** y comprobar que los datos continúan.
7. Registrar el SHA, dominio y resultado en el PR de despliegue. Probar cámara y
   táctil en un dispositivo físico; el CI no sustituye esa comprobación.

Evitar planes facturados sin aprobarlos. El plan gratuito puede suspender el
servicio al agotar la cuota; verificar que el enlace funcione antes de entregarlo.
