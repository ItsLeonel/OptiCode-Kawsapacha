import { createExperienceService } from './application/experience.service'
import { prismaExperienceRepository } from './infrastructure/prisma-experience.repository'
import { privateExperiencePhotoStorage } from './infrastructure/private-experience-photo.storage'

export const experienceService = createExperienceService(
  prismaExperienceRepository,
  privateExperiencePhotoStorage
)
