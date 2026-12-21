import { useEffect, useState, type FormEvent } from 'react'
import {
  knowledgeApi,
  type CommunityKnowledgeItem,
  type MspKnowledgeResource,
} from './community-ecosystem.api'
import './community-ecosystem.css'

interface Props {
  communityId: string | null
  currentUserId?: string | null
  isResponsable?: boolean
  onChanged?: () => void
}

export default function KnowledgeSection({ communityId, currentUserId, isResponsable, onChanged }: Props) {
  const [disclaimer, setDisclaimer] = useState('')
  const [communityEntries, setCommunityEntries] = useState<CommunityKnowledgeItem[]>([])
  const [mspResources, setMspResources] = useState<MspKnowledgeResource[]>([])
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [summary, setSummary] = useState('')
  const [content, setContent] = useState('')
  const [source, setSource] = useState('')
  const [knowCategory, setKnowCategory] = useState('SABER_TRADICIONAL')
  const [originType, setOriginType] = useState('TRADITIONAL_TESTIMONY')

  async function loadKnowledge() {
    if (!communityId) return
    setLoading(true)
    setError('')
    try {
      const res = await knowledgeApi.list(communityId, { q, category })
      setDisclaimer(res.disclaimer)
      setCommunityEntries(res.communityEntries)
      setMspResources(res.mspResources)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar saberes.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadKnowledge()
  }, [communityId, category])

  if (!communityId) {
    return (
      <div className="kce-empty">
        <h3>Selecciona una comunidad</h3>
        <p>Explora saberes ancestrales, testimonios y guías educativas validadas.</p>
      </div>
    )
  }

  async function handlePropose(e: FormEvent) {
    e.preventDefault()
    if (!communityId) return
    setError('')
    setNotice('')
    try {
      await knowledgeApi.propose(communityId, {
        title,
        summary,
        content,
        source,
        category: knowCategory,
        originType,
      })
      setTitle('')
      setSummary('')
      setContent('')
      setSource('')
      setShowForm(false)
      setNotice('Saber registrado como propuesta comunitaria. Solo se marcará como Validado MSP tras revisión institucional.')
      await loadKnowledge()
      onChanged?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al registrar saber.')
    }
  }

  async function handleDelete(id: string) {
    if (!communityId || !confirm('¿Eliminar este saber comunitario?')) return
    try {
      await knowledgeApi.remove(communityId, id)
      setNotice('Saber eliminado.')
      await loadKnowledge()
      onChanged?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar.')
    }
  }

  function renderOriginBadge(origin: string, reviewStatus: string) {
    if (reviewStatus === 'VALIDATED' || origin === 'MSP_VALIDATED') {
      return <span className="kce-badge kce-badge-msp">✓ Validado MSP</span>
    }
    if (reviewStatus === 'NEEDS_CHANGES') {
      return <span className="kce-badge kce-badge-warn">Requiere correcciones</span>
    }
    if (reviewStatus === 'REJECTED') {
      return <span className="kce-badge kce-badge-warn">Rechazado MSP</span>
    }
    if (origin === 'COMMUNITY_PROPOSAL') {
      return <span className="kce-badge kce-badge-gold">Propuesta comunitaria · En revisión</span>
    }
    return <span className="kce-badge">Saber tradicional / testimonio</span>
  }

  return (
    <div className="kce-shell">
      <div className="kce-banner kce-banner-warn">
        <strong>Aviso educativo:</strong> {disclaimer || 'Los saberes tradicionales y recursos comunitarios son informativos y no sustituyen orientación profesional de salud.'}
      </div>

      <div className="kce-toolbar">
        <div className="kce-filters">
          <input
            className="kce-input"
            type="search"
            value={q}
            onChange={e => setQ(e.target.value)}
            placeholder="Buscar saberes o guías..."
            aria-label="Buscar saberes"
          />
          <select className="kce-select" value={category} onChange={e => setCategory(e.target.value)} aria-label="Categoría">
            <option value="">Todas las categorías</option>
            <option value="SABER_TRADICIONAL">Saber tradicional</option>
            <option value="PRACTICA_CULTIVO">Práctica de cultivo</option>
            <option value="USO_PLANTAS">Uso de plantas</option>
            <option value="GUIA_COMUNITARIA">Guía comunitaria</option>
          </select>
          <button type="button" className="kce-btn kce-btn-secondary" onClick={loadKnowledge}>Buscar</button>
        </div>
        <button type="button" className="kce-btn kce-btn-primary" onClick={() => setShowForm(v => !v)}>
          {showForm ? 'Cancelar' : '+ Proponer saber'}
        </button>
      </div>

      {error && <div className="kce-banner kce-banner-error" role="alert">{error}</div>}
      {notice && <div className="kce-banner" role="status">{notice}</div>}

      {showForm && (
        <form className="kce-form" onSubmit={handlePropose}>
          <div className="kce-form-row">
            <label className="kce-field">
              Título
              <input className="kce-input" value={title} onChange={e => setTitle(e.target.value)} required minLength={4} placeholder="Ej. Secado a la sombra de hierbaluisa" />
            </label>
            <label className="kce-field">
              Tipo de aporte
              <select className="kce-select" value={originType} onChange={e => setOriginType(e.target.value)}>
                <option value="TRADITIONAL_TESTIMONY">Saber tradicional / Testimonio</option>
                <option value="COMMUNITY_PROPOSAL">Propuesta educativa para revisión MSP</option>
              </select>
            </label>
            <label className="kce-field">
              Categoría
              <select className="kce-select" value={knowCategory} onChange={e => setKnowCategory(e.target.value)}>
                <option value="SABER_TRADICIONAL">Saber tradicional</option>
                <option value="PRACTICA_CULTIVO">Práctica de cultivo</option>
                <option value="USO_PLANTAS">Uso de plantas</option>
                <option value="GUIA_COMUNITARIA">Guía comunitaria</option>
              </select>
            </label>
          </div>
          <label className="kce-field">
            Resumen breve
            <input className="kce-input" value={summary} onChange={e => setSummary(e.target.value)} required minLength={10} placeholder="Idea principal del saber o buena práctica..." />
          </label>
          <label className="kce-field">
            Desarrollo completo
            <textarea className="kce-textarea" value={content} onChange={e => setContent(e.target.value)} required minLength={20} placeholder="Detalla el procedimiento, cuidados o relato..." />
          </label>
          <label className="kce-field">
            Fuente o referencia (obligatoria)
            <input className="kce-input" value={source} onChange={e => setSource(e.target.value)} required minLength={3} placeholder="Ej. Lineamientos MSP 2017 p. 50 / Testimonio de sabedora local" />
          </label>
          <button type="submit" className="kce-btn kce-btn-primary" style={{ alignSelf: 'flex-end' }}>
            Enviar aporte
          </button>
        </form>
      )}

      {loading ? (
        <p>Cargando biblioteca...</p>
      ) : (
        <>
          {mspResources.length > 0 && (
            <section className="kce-list">
              <h4 style={{ margin: '4px 0' }}>Recursos institucionales MSP ({mspResources.length})</h4>
              {mspResources.map(res => (
                <article className="kce-card" key={res.id}>
                  <div className="kce-card-header">
                    <h3 className="kce-card-title">{res.title}</h3>
                    <span className="kce-badge kce-badge-msp">✓ Oficial MSP · {res.kind}</span>
                  </div>
                  <p style={{ margin: '4px 0' }}>{res.description}</p>
                  <div className="kce-meta">
                    <span>Fuente: {res.source}</span>
                    {res.fileUrl && (
                      <a href={res.fileUrl} target="_blank" rel="noreferrer" className="kce-btn kce-btn-secondary">
                        Abrir recurso
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </section>
          )}

          <section className="kce-list">
            <h4 style={{ margin: '8px 0 4px' }}>Saberes y propuestas de la comunidad ({communityEntries.length})</h4>
            {communityEntries.length === 0 ? (
              <div className="kce-empty">
                Aún no hay saberes registrados en esta comunidad. Comparte una práctica o testimonio con su fuente.
              </div>
            ) : (
              communityEntries.map(entry => (
                <article className="kce-card" key={entry.id}>
                  <div className="kce-card-header">
                    <h3 className="kce-card-title">{entry.title}</h3>
                    {renderOriginBadge(entry.originType, entry.reviewStatus)}
                  </div>
                  <p style={{ margin: '4px 0', fontWeight: 600 }}>{entry.summary}</p>
                  <p style={{ margin: '6px 0', whiteSpace: 'pre-wrap' }}>{entry.content}</p>
                  <div className="kce-meta">
                    <span>📚 Fuente: {entry.source}</span>
                    <span>Por {entry.author.name}</span>
                    <span>{new Date(entry.createdAt).toLocaleDateString('es-EC')}</span>
                  </div>
                  {entry.reviewNote && (
                    <div className="kce-banner" style={{ marginTop: 8 }}>
                      Observación MSP: {entry.reviewNote}
                    </div>
                  )}
                  {(entry.authorId === currentUserId || isResponsable) && (
                    <div className="kce-actions-row">
                      <button type="button" className="kce-btn kce-btn-danger" onClick={() => handleDelete(entry.id)}>
                        Eliminar
                      </button>
                    </div>
                  )}
                </article>
              ))
            )}
          </section>
        </>
      )}
    </div>
  )
}
