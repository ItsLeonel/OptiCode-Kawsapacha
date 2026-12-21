import { useEffect, useState } from 'react'
import { communityFeedApi, type RankingResponse } from './community-ecosystem.api'
import { ECUADOR_PROVINCES } from '../../shared/components/EcuadorGardensMap'
import './community-ecosystem.css'

interface Props {
  activeCommunityId?: string | null
  defaultProvince?: string
}

export default function RankingSection({ activeCommunityId, defaultProvince = '' }: Props) {
  const [scope, setScope] = useState<'national' | 'province'>('national')
  const [province, setProvince] = useState(defaultProvince)
  const [mode, setMode] = useState<'total' | 'normalized'>('total')
  const [data, setData] = useState<RankingResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function loadRanking() {
    setLoading(true)
    setError('')
    try {
      const res = await communityFeedApi.getRanking({
        scope,
        province: scope === 'province' ? province : undefined,
        mode,
        communityId: activeCommunityId ?? undefined,
      })
      setData(res)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar el ranking.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadRanking()
  }, [scope, mode, province, activeCommunityId])

  const medals = ['🥇', '🥈', '🥉']

  return (
    <div className="kce-shell">
      <div className="kce-toolbar">
        <div className="kce-filters">
          <select className="kce-select" value={scope} onChange={e => setScope(e.target.value as 'national' | 'province')} aria-label="Alcance del ranking">
            <option value="national">🇪🇨 Ranking Nacional</option>
            <option value="province">📍 Ranking Provincial</option>
          </select>
          {scope === 'province' && (
            <select
              className="kce-select"
              value={province}
              onChange={e => setProvince(e.target.value)}
              aria-label="Provincia"
            >
              <option value="">Todas las provincias</option>
              {ECUADOR_PROVINCES.map(p => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          )}
          <select className="kce-select" value={mode} onChange={e => setMode(e.target.value as 'total' | 'normalized')} aria-label="Criterio de orden">
            <option value="total">Semillas totales confirmadas</option>
            <option value="normalized">Promedio por integrante (competencia positiva)</option>
          </select>
        </div>
      </div>

      {data?.rule && (
        <div className="kce-banner">
          <strong>Criterio de clasificación ({data.rule.version}):</strong> {data.rule.formula} · <em>{data.rule.eligibility}</em>
        </div>
      )}

      {data?.highlighted && (
        <div className={`kce-banner ${data.highlighted.eligible ? '' : 'kce-banner-warn'}`}>
          {data.highlighted.entry ? (
            <strong>
              Tu comunidad ocupa el puesto #{data.highlighted.entry.position} con {data.highlighted.entry.netPoints} Semillas de vida ({data.highlighted.entry.normalizedScore} por integrante).
            </strong>
          ) : (
            <span>{data.highlighted.reason}</span>
          )}
        </div>
      )}

      {error && <div className="kce-banner kce-banner-error">{error}</div>}

      {loading ? (
        <p>Calculando ranking desde el servidor...</p>
      ) : !data || data.items.length === 0 ? (
        <div className="kce-empty">
          <h3>Sin comunidades clasificadas todavía</h3>
          <p>Solo aparecen las comunidades aprobadas con actividad registrada.</p>
        </div>
      ) : (
        <>
          <section className="kce-podium" aria-label="Podio de comunidades">
            {data.podium.map((entry, idx) => (
              <article className="kce-podium-card" data-rank={idx + 1} key={entry.communityId}>
                <div style={{ fontSize: '1.8rem' }} aria-hidden="true">{medals[idx] || '🌿'}</div>
                <strong style={{ display: 'block', fontSize: '1rem', marginTop: 4 }}>#{entry.position} {entry.name}</strong>
                <small style={{ color: '#5c4b2d' }}>{entry.province}</small>
                <div style={{ marginTop: 8, fontWeight: 800, fontSize: '1.05rem', color: '#1b4d27' }}>
                  {mode === 'normalized' ? `${entry.normalizedScore} pts/int.` : `${entry.netPoints} Semillas`}
                </div>
                <small>{entry.validatedActivitiesCount} actividades · {entry.activeMembersCount} integrantes</small>
              </article>
            ))}
          </section>

          <section className="kce-list" aria-label="Tabla general de clasificación">
            {data.items.map(entry => {
              const isMine = entry.communityId === activeCommunityId
              const topScore = Math.max(1, data.podium[0]?.scoreUsed ?? 1)
              const pct = Math.min(100, Math.round((entry.scoreUsed / topScore) * 100))
              return (
                <article
                  className="kce-card"
                  key={entry.communityId}
                  style={isMine ? { borderColor: '#2e7d32', borderWidth: 2 } : undefined}
                >
                  <div className="kce-card-header">
                    <div>
                      <strong style={{ fontSize: '1rem' }}>#{entry.position} · {entry.name}</strong>
                      {isMine && <span className="kce-badge kce-badge-msp" style={{ marginLeft: 8 }}>Tu comunidad</span>}
                    </div>
                    <span className="kce-badge kce-badge-gold">
                      {entry.netPoints} Semillas · {entry.normalizedScore}/int.
                    </span>
                  </div>
                  <div className="kce-meta" style={{ marginBottom: 6 }}>
                    <span>📍 {entry.province}</span>
                    <span>👥 {entry.activeMembersCount} integrantes</span>
                    <span>🌿 {entry.gardensCount} huerto(s)</span>
                    <span>✅ {entry.validatedActivitiesCount} actividades válidas</span>
                  </div>
                  <div className="kce-progress-track" aria-hidden="true">
                    <div className="kce-progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                </article>
              )
            })}
          </section>
        </>
      )}
    </div>
  )
}
