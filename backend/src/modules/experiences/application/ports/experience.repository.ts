import type { ExperienceCategory, ExperienceVisibility } from '../../domain/experience-rules'

export interface ExperiencePhotoMeta {
  id: string
  experienceId: string
  filePath: string
  mimeType: string
  fileSize: number
  caption: string
  createdAt: Date
}

export interface ExperienceRecord {
  id: string
  communityId: string
  authorId: string
  title: string
  content: string
  category: string
  visibility: string
  isDeleted: boolean
  createdAt: Date
  updatedAt: Date
  author: { id: string; name: string; role: string }
  photos: ExperiencePhotoMeta[]
}

export interface UploadedPhotoBuffer {
  buffer: Buffer
  mimetype: string
  size: number
  caption?: string
}

export interface ExperienceStoragePort {
  savePrivatePhoto(file: UploadedPhotoBuffer): Promise<{ filePath: string; mimeType: string; fileSize: number }>
  readPrivatePhoto(filePath: string): Promise<Buffer>
  removePrivatePhoto(filePath: string): Promise<void>
}

export interface ExperienceRepository {
  getActiveMembership(communityId: string, userId: string): Promise<{ roleInCommunity: string } | null>
  listExperiences(params: {
    communityId: string
    q?: string
    category?: string
    page: number
    limit: number
  }): Promise<{ items: ExperienceRecord[]; total: number }>
  findExperienceById(communityId: string, experienceId: string): Promise<ExperienceRecord | null>
  createExperience(data: {
    communityId: string
    authorId: string
    title: string
    content: string
    category: ExperienceCategory
    visibility: ExperienceVisibility
    photos: Array<{ filePath: string; mimeType: string; fileSize: number; caption: string }>
  }): Promise<ExperienceRecord>
  updateExperience(
    experienceId: string,
    data: { title: string; content: string; category: ExperienceCategory; visibility: ExperienceVisibility }
  ): Promise<ExperienceRecord>
  softDeleteExperience(experienceId: string, deletedById: string): Promise<void>
  findPhotoById(communityId: string, experienceId: string, photoId: string): Promise<ExperiencePhotoMeta | null>
}
