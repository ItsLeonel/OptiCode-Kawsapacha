import { prisma } from '../../../infrastructure/database/prisma'
import type { ExperienceRepository } from '../application/ports/experience.repository'

const authorSelect = { id: true, name: true, role: true } as const

export const prismaExperienceRepository: ExperienceRepository = {
  async getActiveMembership(communityId, userId) {
    return prisma.communityMember.findFirst({
      where: { communityId, userId, status: 'ACCEPTED' },
      select: { roleInCommunity: true },
    })
  },

  async listExperiences({ communityId, q, category, page, limit }) {
    const where: any = { communityId, isDeleted: false }
    if (category) where.category = category
    if (q) {
      where.OR = [{ title: { contains: q } }, { content: { contains: q } }]
    }
    const [items, total] = await Promise.all([
      prisma.gardenExperience.findMany({
        where,
        include: {
          author: { select: authorSelect },
          photos: { orderBy: { createdAt: 'asc' } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.gardenExperience.count({ where }),
    ])
    return { items, total }
  },

  findExperienceById(communityId, experienceId) {
    return prisma.gardenExperience.findFirst({
      where: { id: experienceId, communityId },
      include: {
        author: { select: authorSelect },
        photos: { orderBy: { createdAt: 'asc' } },
      },
    })
  },

  createExperience(data) {
    return prisma.gardenExperience.create({
      data: {
        communityId: data.communityId,
        authorId: data.authorId,
        title: data.title,
        content: data.content,
        category: data.category,
        visibility: data.visibility,
        photos: { create: data.photos },
      },
      include: {
        author: { select: authorSelect },
        photos: { orderBy: { createdAt: 'asc' } },
      },
    })
  },

  updateExperience(experienceId, data) {
    return prisma.gardenExperience.update({
      where: { id: experienceId },
      data,
      include: {
        author: { select: authorSelect },
        photos: { orderBy: { createdAt: 'asc' } },
      },
    })
  },

  async softDeleteExperience(experienceId, deletedById) {
    await prisma.gardenExperience.update({
      where: { id: experienceId },
      data: { isDeleted: true, deletedAt: new Date(), deletedById },
    })
  },

  findPhotoById(communityId, experienceId, photoId) {
    return prisma.experiencePhoto.findFirst({
      where: {
        id: photoId,
        experienceId,
        experience: { communityId, isDeleted: false },
      },
    })
  },
}
