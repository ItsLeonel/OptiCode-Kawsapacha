import type { Request, Response, NextFunction } from 'express'
import { fail } from '../utils/response'
import { MulterError } from 'multer'

export function errorMiddleware(
  err: Error & { status?: number; type?: string },
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  console.error('[ERROR]', err.message)
  if (err instanceof SyntaxError && (err.status === 400 || err.type === 'entity.parse.failed')) {
    fail(res, 'INVALID_JSON', 'El cuerpo de la solicitud no tiene un formato JSON válido. Revisa los datos enviados.', 400)
    return
  }
  if (err.message.startsWith('CORS bloqueado')) {
    fail(res, 'CORS_FORBIDDEN', 'Origen no autorizado para acceder a este servidor.', 403)
    return
  }
  if (err instanceof MulterError && err.code !== 'LIMIT_FILE_SIZE') {
    fail(res, 'INVALID_UPLOAD', 'Envía una sola fotografía válida en el campo correspondiente.', 400)
    return
  }

  // Errores de Multer (tamaño o tipo de archivo)
  if (err.message.includes('File too large')) {
    fail(res, 'FILE_TOO_LARGE', 'La imagen supera el tamaño máximo permitido (3 MB en el cliente / 5 MB en el servidor).', 400)
    return
  }
  if (err.message.includes('Solo se permiten')) {
    fail(res, 'INVALID_FILE_TYPE', err.message, 400)
    return
  }

  // Error genérico del servidor
  fail(res, 'INTERNAL_ERROR', 'Ocurrió un error interno del servidor. Inténtalo nuevamente en unos momentos.', 500)
}
