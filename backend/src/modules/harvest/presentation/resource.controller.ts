// backend/src/modules/harvest/presentation/resource.controller.ts
import type { Response } from 'express'
import type { AuthRequest } from '../../../shared/types/index'
import { ok, fail } from '../../../shared/utils/response'
import { validateResourceInput } from '../domain/resource'
import * as resourceService from '../resource.module'

export async function list(req: AuthRequest, res: Response): Promise<void> {
  try {
    const communityId = String(req.params['id'] ?? '')
    const resources = await resourceService.listResources(communityId)
    ok(res, { resources }, 'Recursos de la comunidad.')
  } catch {
    fail(res, 'INTERNAL_ERROR', 'No se pudo cargar el inventario de la bodega. Inténtalo nuevamente.', 500)
  }
}

export async function create(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'Debes iniciar sesión para registrar recursos.', 401)
  const communityId = String(req.params['id'] ?? '')
  const body = (req.body ?? {}) as Record<string, unknown>

  const candidate = {
    name: typeof body['name'] === 'string' ? body['name'].trim() : body['name'],
    category: typeof body['category'] === 'string' ? body['category'].trim().toUpperCase() : body['category'],
    quantity: body['quantity'] === undefined || body['quantity'] === '' ? 1 : Number(body['quantity']),
    unit: body['unit'] === undefined || String(body['unit']).trim() === '' ? 'unidades' : String(body['unit']).trim(),
    status: body['status'] === undefined || String(body['status']).trim() === '' ? 'DISPONIBLE' : String(body['status']).trim().toUpperCase(),
    description: typeof body['description'] === 'string' ? body['description'].trim() : '',
  }

  const validation = validateResourceInput(candidate, false)
  if (!validation.valid) {
    return void fail(res, 'VALIDATION_ERROR', validation.firstError || 'Revisa los datos del recurso.', 400, validation.errors)
  }

  try {
    const resource = await resourceService.createResource(communityId, {
      name: candidate.name as string,
      category: candidate.category as string,
      quantity: candidate.quantity,
      unit: candidate.unit,
      status: candidate.status,
      description: candidate.description,
    })
    ok(res, { resource }, 'Recurso registrado en la bodega comunitaria.', 201)
  } catch {
    fail(res, 'INTERNAL_ERROR', 'Error al guardar el recurso en la bodega. Inténtalo nuevamente.', 500)
  }
}

export async function update(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'Debes iniciar sesión para actualizar recursos.', 401)
  const communityId = String(req.params['id'] ?? '')
  const resourceId = String(req.params['resourceId'] ?? '')
  const body = (req.body ?? {}) as Record<string, unknown>

  const data: Record<string, unknown> = {}
  if (body['name'] !== undefined) data['name'] = typeof body['name'] === 'string' ? body['name'].trim() : body['name']
  if (body['category'] !== undefined) data['category'] = typeof body['category'] === 'string' ? body['category'].trim().toUpperCase() : body['category']
  if (body['quantity'] !== undefined) data['quantity'] = Number(body['quantity'])
  if (body['unit'] !== undefined) data['unit'] = typeof body['unit'] === 'string' ? body['unit'].trim() : body['unit']
  if (body['status'] !== undefined) data['status'] = typeof body['status'] === 'string' ? body['status'].trim().toUpperCase() : body['status']
  if (body['description'] !== undefined) data['description'] = typeof body['description'] === 'string' ? body['description'].trim() : body['description']

  const validation = validateResourceInput(data, true)
  if (!validation.valid) {
    return void fail(res, 'VALIDATION_ERROR', validation.firstError || 'Revisa los cambios del recurso.', 400, validation.errors)
  }

  try {
    const resource = await resourceService.updateResource(resourceId, data, communityId)
    ok(res, { resource }, 'Recurso actualizado correctamente.')
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code
    if (code === 'NOT_FOUND') {
      fail(res, 'NOT_FOUND', (err as Error).message, 404)
      return
    }
    fail(res, 'INTERNAL_ERROR', 'Error al actualizar el recurso en la bodega.', 500)
  }
}

export async function remove(req: AuthRequest, res: Response): Promise<void> {
  if (!req.user) return void fail(res, 'UNAUTHORIZED', 'Debes iniciar sesión para eliminar recursos.', 401)
  const communityId = String(req.params['id'] ?? '')
  const resourceId = String(req.params['resourceId'] ?? '')

  try {
    await resourceService.deleteResource(resourceId, communityId)
    ok(res, {}, 'Recurso eliminado de la bodega.')
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code
    if (code === 'NOT_FOUND') {
      fail(res, 'NOT_FOUND', (err as Error).message, 404)
      return
    }
    fail(res, 'INTERNAL_ERROR', 'Error al eliminar el recurso de la bodega.', 500)
  }
}
