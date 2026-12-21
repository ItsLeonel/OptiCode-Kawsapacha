import { useEffect, useState } from 'react'
import EcuadorGardensMap from '../../shared/components/EcuadorGardensMap'
import {
  communityFeedApi,
  type DirectoryCommunity,
  type SharedGardenSummary,
} from './community-ecosystem.api'
import './community-ecosystem.css'

export function DirectorySection({ onJoinOpen }: { onJoinOpen?: () => void }) {
  const [view, setView] = useState<'list' | 'map'>('list')
  const [items, setItems] = useState<DirectoryCommunity[]>([])
  const [q, setQ] = useState('')
  const [province, setProvince] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function load() {
    setLoading(true)
    setError('')
    try {
      const res = await communityFeedApi.getDirectory({ q, province })
      setItems(res.items)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar directorio.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  return (
    <div className="kce-shell">
      <div className="kce-toolbar">
        <div role="group" aria-label="Vista del directorio" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button type="button" aria-pressed={view === 'list'} className={`kce-btn ${view === 'list' ? 'kce-btn-primary' : 'kce-btn-secondary'}`} onClick={() => setView('list')}>
            📋 Directorio de comunidades
          </button>
          <button type="button" aria-pressed={view === 'map'} className={`kce-btn ${view === 'map' ? 'kce-btn-primary' : 'kce-btn-secondary'}`} onClick={() => setView('map')}>
            🗺️ Mapa de huertos (Ecuador)
          </button>
        </div>
        {onJoinOpen && (
          <button type="button" className="kce-btn kce-btn-primary" onClick={onJoinOpen}>
            Unirme por invitación
          </button>
        )}
      </div>

      {view === 'map' ? (
        <EcuadorGardensMap />
      ) : (
        <>
          <div className="kce-toolbar">
            <div className="kce-filters">
              <input
                className="kce-input"
                type="search"
                value={q}
                onChange={e => setQ(e.target.value)}
                placeholder="Buscar comunidad por nombre o sector..."
                aria-label="Buscar comunidad"
              />
              <input
                className="kce-input"
                value={province}
                onChange={e => setProvince(e.target.value)}
                placeholder="Filtrar provincia (ej. Pichincha)"
                aria-label="Filtrar provincia"
              />
              <button type="button" className="kce-btn kce-btn-secondary" onClick={load}>
                Filtrar
              </button>
            </div>
          </div>

      {error && <div className="kce-banner kce-banner-error">{error}</div>}
      {loading ? (
        <p>Cargando comunidades...</p>
      ) : items.length === 0 ? (
        <div className="kce-empty">No se encontraron comunidades con los filtros seleccionados.</div>
      ) : (
        <div className="kce-grid">
          {items.map(c => (
            <article className="kce-card" key={c.id}>
              <div className="kce-card-header">
                <h3 className="kce-card-title">{c.name}</h3>
                <span className={`kce-badge ${c.status === 'APPROVED' ? '' : 'kce-badge-gold'}`}>
                  {c.status === 'APPROVED' ? '✓ Verificada MSP' : 'En verificación'}
                </span>
              </div>
              <div className="kce-meta">
                <span>📍 {c.province || c.location}</span>
                <span>Tipo: {c.type}</span>
              </div>
              <p style={{ margin: '8px 0', fontSize: '0.88rem' }}>{c.description}</p>
              <div className="kce-meta">
                <span>👥 {c.membersCount} integrante(s)</span>
                <span>🌿 {c.gardensCount} huerto(s)</span>
                {c.isMember && <span className="kce-badge kce-badge-msp">Tu comunidad ({c.memberRole})</span>}
              </div>
            </article>
          ))}
        </div>
      )}
        </>
      )}
    </div>
  )
}

export function SharedGardensSection({
  communityId,
  onOpenGarden,
}: {
  communityId: string | null
  onOpenGarden?: () => void
}) {
  const [gardens, setGardens] = useState<SharedGardenSummary[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!communityId) return
    setLoading(true)
    setError('')
    communityFeedApi
      .getSharedGardens(communityId)
      .then(res => setGardens(res.gardens))
      .catch(err => setError(err instanceof Error ? err.message : 'Error al cargar huertos compartidos.'))
      .finally(() => setLoading(false))
  }, [communityId])

  if (!communityId) {
    return <div className="kce-empty">Selecciona una comunidad para ver sus huertos autorizados.</div>
  }

  return (
    <div className="kce-shell">
      {error && <div className="kce-banner kce-banner-error">{error}</div>}
      {loading ? (
        <p>Cargando huertos compartidos...</p>
      ) : gardens.length === 0 ? (
        <div className="kce-empty">
          <h3>Tu comunidad aún no tiene huertos registrados</h3>
          <p>Registra el huerto real de tu comunidad para verlo aquí junto a sus plantas y área.</p>
          {onOpenGarden && (
            <button type="button" className="kce-btn kce-btn-primary" style={{ marginTop: 10 }} onClick={onOpenGarden}>
              Ir a configurar huerto
            </button>
          )}
        </div>
      ) : (
        <div className="kce-grid">
          {gardens.map(g => (
            <article className="kce-card" key={g.id}>
              <div className="kce-card-header">
                <h3 className="kce-card-title">{g.name}</h3>
                <span className="kce-badge">{g.areaM2} m²</span>
              </div>
              <div className="kce-meta">
                <span>📍 {g.province}{g.canton ? `, ${g.canton}` : ''}</span>
                <span>Diseño: {g.kind}</span>
              </div>
              <div className="kce-meta" style={{ marginTop: 6 }}>
                <span>🌱 {g.plantsCount} planta(s) activas</span>
                {g.soilType && <span>Suelo: {g.soilType}</span>}
              </div>
              {onOpenGarden && (
                <div className="kce-actions-row">
                  <button type="button" className="kce-btn kce-btn-primary" onClick={onOpenGarden}>
                    Abrir huerto compartido
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
