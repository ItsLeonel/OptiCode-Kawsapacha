import type { ResourceInput } from '../domain/resource'
import type { ResourceRepository } from './ports/resource.repository'

/** Casos de uso sin dependencia directa de Prisma, SQLite o HTTP. */
export function createResourceService<T>(repository: ResourceRepository<T>) {
  async function assertResourceBelongsToCommunity(resourceId: string, communityId?: string) {
    if (!repository.findById) return
    const existing = await repository.findById(resourceId)
    if (!existing) {
      throw Object.assign(new Error('El recurso solicitado no existe en la bodega comunitaria.'), {
        code: 'NOT_FOUND',
      })
    }
    if (communityId && existing.communityId && existing.communityId !== communityId) {
      throw Object.assign(new Error('El recurso no pertenece a la comunidad seleccionada.'), {
        code: 'NOT_FOUND',
      })
    }
  }

  return {
    listResources: (communityId: string) => repository.findMany(communityId),
    createResource: (communityId: string, data: ResourceInput) => repository.create(communityId, data),
    async updateResource(resourceId: string, data: Partial<ResourceInput>, communityId?: string) {
      await assertResourceBelongsToCommunity(resourceId, communityId)
      return repository.update(resourceId, data)
    },
    async deleteResource(resourceId: string, communityId?: string) {
      await assertResourceBelongsToCommunity(resourceId, communityId)
      return repository.delete(resourceId)
    },
  }
}
