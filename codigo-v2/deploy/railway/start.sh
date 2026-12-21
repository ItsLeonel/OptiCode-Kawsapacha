#!/bin/sh
set -eu
umask 077

if [ -n "${RAILWAY_ENVIRONMENT_ID:-}" ] && [ "${RAILWAY_VOLUME_MOUNT_PATH:-}" != "/data" ]; then
  echo >&2 'Adjunta el volumen persistente de Railway en /data antes de iniciar.'
  exit 1
fi
: "${JWT_SECRET:?Configura JWT_SECRET como secreto del servicio}"
if [ "${#JWT_SECRET}" -lt 48 ]; then
  echo >&2 'JWT_SECRET debe tener al menos 48 caracteres.'
  exit 1
fi
if [ -z "${CORS_ORIGIN:-}" ]; then
  : "${RAILWAY_PUBLIC_DOMAIN:?Genera el dominio público o asigna CORS_ORIGIN explícitamente}"
  export CORS_ORIGIN="https://$RAILWAY_PUBLIC_DOMAIN"
fi
mkdir -p /data/sqlite /data/uploads /data/media
chown node:node /data/sqlite /data/uploads /data/media
export NODE_ENV=production ALLOW_LAN_CORS=false
export DATABASE_URL=file:/data/sqlite/kawsapacha.db
export UPLOADS_DIR=/data/uploads PRIVATE_MEDIA_DIR=/data/media
export PORT="${PORT:-8080}"

gosu node ./node_modules/.bin/prisma migrate deploy
gosu node npm run prisma:seed
gosu node node bootstrap-admin.cjs
unset KAWSAPACHA_ADMIN_PASSWORD
exec gosu node node serve.cjs
