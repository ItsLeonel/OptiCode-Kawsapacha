import { request } from '../../shared/api/transport'

export type Decision = 'APPROVED' | 'REJECTED'
export interface ReviewGarden {
  id: string
  name: string
  kind: string
  areaM2: number
  province: string
  canton: string
  parish: string
  reference: string
  characteristics: string | null
  photoUrl: string | null
  community: { name: string } | null
  createdBy: { name: string }
  reviewStatus: Decision | 'PENDING'
  reviewReason: string | null
  reviewedAt: string | null
  reviewer?: string
  updatedAt: string
  _count: { plants: number; activities: number }
}

export interface GardenPage { gardens: ReviewGarden[]; total: number; page: number; limit: number }
const root = '/api/admin/msp'
export const management = {
  list(search: string, status: string, page: number) {
    const qs = new URLSearchParams({ search, status, page: String(page) })
    return request<GardenPage>(root + '/gardens?' + qs)
  },
  review(garden: ReviewGarden, action: Decision, reason: string) {
    return request(root + '/gardens/' + encodeURIComponent(garden.id) + '/review', {
      method: 'POST', body: JSON.stringify({ action, reason, updatedAt: garden.updatedAt }),
    })
  },
  save(id: string | undefined, values: Record<string, unknown>) {
    return request(root + '/catalog' + (id ? '/' + encodeURIComponent(id) : ''), {
      method: id ? 'PATCH' : 'POST', body: JSON.stringify(values),
    })
  },
  remove(id: string) {
    return request(root + '/catalog/' + encodeURIComponent(id), { method: 'DELETE' })
  },
}
