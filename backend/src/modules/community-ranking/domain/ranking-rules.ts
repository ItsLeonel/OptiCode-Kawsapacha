export const RANKING_RULE_VERSION = 'c01-v1-propuesta'

export const RANKING_RULE_SUMMARY = {
  version: RANKING_RULE_VERSION,
  status: 'PROPUESTA_EQUIPO_PENDIENTE_RATIFICACION_MSP',
  eligibility: 'Solo comunidades con estado MSP APPROVED.',
  formula:
    'Suma neta de Semillas de vida confirmadas en RewardLedger (restando reversiones) asociadas a actividades de los huertos de cada comunidad. También se calcula el promedio por integrante activo para fomentar la competencia positiva.',
  tieBreakers: [
    '1. Mayor puntaje según criterio activo (neto o normalizado)',
    '2. Mayor cantidad de actividades agrícolas válidas',
    '3. Antigüedad de registro de la comunidad (más antigua primero)',
    '4. Identificador de comunidad (orden determinista)',
  ],
} as const

export interface CommunityRankingCandidate {
  communityId: string
  name: string
  province: string | null
  type: string
  status: string
  createdAt: Date
  activeMembersCount: number
  gardensCount: number
  netPoints: number
  validatedActivitiesCount: number
}

export interface CommunityRankingEntry {
  position: number
  communityId: string
  name: string
  province: string
  type: string
  activeMembersCount: number
  gardensCount: number
  netPoints: number
  normalizedScore: number
  validatedActivitiesCount: number
  scoreUsed: number
}

export function computeCommunityRanking(
  candidates: CommunityRankingCandidate[],
  mode: 'total' | 'normalized' = 'total'
): CommunityRankingEntry[] {
  const eligible = candidates.filter(c => c.status === 'APPROVED')

  const scored = eligible.map(c => {
    const netPoints = Math.max(0, c.netPoints)
    const members = Math.max(1, c.activeMembersCount)
    const normalizedScore = Math.round((netPoints / members) * 100) / 100
    const scoreUsed = mode === 'normalized' ? normalizedScore : netPoints
    return {
      communityId: c.communityId,
      name: c.name,
      province: c.province || 'Sin provincia',
      type: c.type,
      activeMembersCount: c.activeMembersCount,
      gardensCount: c.gardensCount,
      netPoints,
      normalizedScore,
      validatedActivitiesCount: c.validatedActivitiesCount,
      scoreUsed,
      createdAtMs: c.createdAt.getTime(),
    }
  })

  scored.sort((a, b) => {
    if (b.scoreUsed !== a.scoreUsed) return b.scoreUsed - a.scoreUsed
    if (b.validatedActivitiesCount !== a.validatedActivitiesCount) {
      return b.validatedActivitiesCount - a.validatedActivitiesCount
    }
    if (a.createdAtMs !== b.createdAtMs) return a.createdAtMs - b.createdAtMs
    return a.communityId.localeCompare(b.communityId)
  })

  return scored.map((item, idx) => ({
    position: idx + 1,
    communityId: item.communityId,
    name: item.name,
    province: item.province,
    type: item.type,
    activeMembersCount: item.activeMembersCount,
    gardensCount: item.gardensCount,
    netPoints: item.netPoints,
    normalizedScore: item.normalizedScore,
    validatedActivitiesCount: item.validatedActivitiesCount,
    scoreUsed: item.scoreUsed,
  }))
}
