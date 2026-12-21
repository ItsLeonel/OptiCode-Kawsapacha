import { useEffect, useState, type FormEvent } from 'react'
import { communityEventsApi, type UnifiedEvent } from './community-ecosystem.api'
import './community-ecosystem.css'

interface Props {
  communityId: string | null
  defaultProvince?: string
  onChanged?: () => void
}

export default function EventsSection({ communityId, defaultProvince = 'Pichincha', onChanged }: Props) {
  const [events, setEvents] = useState<UnifiedEvent[]>([])
  const [canManageLocal, setCanManageLocal] = useState(false)
  const [scope, setScope] = useState('')
  const [includePast, setIncludePast] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [startsAt, setStartsAt] = useState('')
  const [province, setProvince] = useState(defaultProvince)
  const [approximatePlace, setApproximatePlace] = useState('')

  async function loadEvents() {
    if (!communityId) return
    setLoading(true)
    setError('')
    try {
      const res = await communityEventsApi.list(communityId, { scope, includePast })
      setEvents(res.events)
      setCanManageLocal(res.canManageLocal)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar eventos.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadEvents()
  }, [communityId, scope, includePast])

  if (!communityId) {
    return (
      <div className="kce-empty">
        <h3>Selecciona una comunidad</h3>
        <p>Aquí verás las mingas y talleres locales junto con los encuentros oficiales del MSP.</p>
      </div>
    )
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault()
    if (!communityId) return
    setError('')
    setNotice('')
    try {
      await communityEventsApi.create(communityId, {
        title,
        description,
        startsAt: new Date(startsAt).toISOString(),
        province,
        approximatePlace,
        timezone: 'America/Guayaquil',
      })
      setTitle('')
      setDescription('')
      setStartsAt('')
      setApproximatePlace('')
      setShowForm(false)
      setNotice('Evento comunitario programado y notificado a los integrantes.')
      await loadEvents()
      onChanged?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al programar evento.')
    }
  }

  async function handleCancel(eventId: string) {
    if (!communityId) return
    const reason = prompt('Motivo de cancelación del evento:')
    if (!reason?.trim()) return
    try {
      await communityEventsApi.cancel(communityId, eventId, reason)
      setNotice('Evento cancelado y notificado.')
      await loadEvents()
      onChanged?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cancelar evento.')
    }
  }

  async function handleInterest(eventId: string) {
    if (!communityId) return
    try {
      await communityEventsApi.toggleInterest(communityId, eventId)
      await loadEvents()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar tu participación.')
    }
  }

  return (
    <div className="kce-shell">
      <div className="kce-toolbar">
        <div className="kce-filters">
          <select className="kce-select" value={scope} onChange={e => setScope(e.target.value)} aria-label="Filtrar alcance">
            <option value="">Todos los encuentros</option>
            <option value="LOCAL">Solo eventos de mi comunidad</option>
            <option value="MSP">Solo actividades oficiales MSP</option>
          </select>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.86rem' }}>
            <input type="checkbox" checked={includePast} onChange={e => setIncludePast(e.target.checked)} />
            Incluir finalizados
          </label>
        </div>
        {canManageLocal && (
          <button type="button" className="kce-btn kce-btn-primary" onClick={() => setShowForm(v => !v)}>
            {showForm ? 'Cancelar' : '+ Programar minga / taller'}
          </button>
        )}
      </div>

      {error && <div className="kce-banner kce-banner-error" role="alert">{error}</div>}
      {notice && <div className="kce-banner" role="status">{notice}</div>}

      {showForm && canManageLocal && (
        <form className="kce-form" onSubmit={handleCreate}>
          <div className="kce-form-row">
            <label className="kce-field">
              Nombre del encuentro
              <input className="kce-input" value={title} onChange={e => setTitle(e.target.value)} required minLength={4} placeholder="Ej. Minga de preparación de tierra" />
            </label>
            <label className="kce-field">
              Fecha y hora (Ecuador)
              <input className="kce-input" type="datetime-local" value={startsAt} onChange={e => setStartsAt(e.target.value)} required />
            </label>
          </div>
          <div className="kce-form-row">
            <label className="kce-field">
              Provincia
              <input className="kce-input" value={province} onChange={e => setProvince(e.target.value)} required />
            </label>
            <label className="kce-field">
              Lugar aproximado
              <input className="kce-input" value={approximatePlace} onChange={e => setApproximatePlace(e.target.value)} placeholder="Ej. Parque central / Casa comunal" />
            </label>
          </div>
          <label className="kce-field">
            Descripción
            <textarea className="kce-textarea" value={description} onChange={e => setDescription(e.target.value)} placeholder="Actividades previstas, materiales sugeridos..." />
          </label>
          <button type="submit" className="kce-btn kce-btn-primary" style={{ alignSelf: 'flex-end' }}>
            Guardar evento
          </button>
        </form>
      )}

      {loading ? (
        <p>Cargando agenda...</p>
      ) : events.length === 0 ? (
        <div className="kce-empty">
          <h3>No hay eventos programados</h3>
          <p>Cuando tu Responsable comunitario o el MSP publiquen mingas, talleres o ferias, aparecerán aquí.</p>
        </div>
      ) : (
        <div className="kce-list">
          {events.map(ev => (
            <article className="kce-card" key={`${ev.origin}-${ev.id}`}>
              <div className="kce-card-header">
                <h3 className="kce-card-title">{ev.title}</h3>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <span className={`kce-badge ${ev.origin === 'MSP' ? 'kce-badge-msp' : 'kce-badge-gold'}`}>
                    {ev.origin === 'MSP' ? `Oficial MSP · ${ev.scope}` : 'Comunidad local'}
                  </span>
                  <span className={`kce-badge ${ev.status === 'CANCELLED' ? 'kce-badge-warn' : ev.status === 'FINISHED' ? 'kce-badge-muted' : ''}`}>
                    {ev.status === 'SCHEDULED' ? 'Programado' : ev.status === 'CANCELLED' ? 'Cancelado' : 'Finalizado'}
                  </span>
                </div>
              </div>
              <div className="kce-meta">
                <span>📅 {new Date(ev.startsAt).toLocaleString('es-EC')} ({ev.timezone})</span>
                <span>📍 {ev.approximatePlace || ev.province}</span>
                <span>Organiza: {ev.organizerName}</span>
              </div>
              {ev.description && <p style={{ margin: '8px 0 4px' }}>{ev.description}</p>}
              {ev.cancelledReason && (
                <div className="kce-banner kce-banner-warn" style={{ marginTop: 6 }}>
                  Cancelado: {ev.cancelledReason}
                </div>
              )}
              {ev.origin === 'COMMUNITY' && ev.status === 'SCHEDULED' && (
                <div className="kce-actions-row">
                  <button
                    type="button"
                    className={`kce-btn ${ev.userInterested ? 'kce-btn-gold' : 'kce-btn-primary'}`}
                    onClick={() => handleInterest(ev.id)}
                  >
                    {ev.userInterested ? '✓ Participaré' : 'Me interesa participar'} ({ev.interestCount})
                  </button>
                  {canManageLocal && (
                    <button type="button" className="kce-btn kce-btn-danger" onClick={() => handleCancel(ev.id)}>
                      Cancelar evento
                    </button>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
