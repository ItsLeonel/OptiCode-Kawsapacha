import { useEffect, useState, type FormEvent } from 'react'
import {
  experienceApi,
  fetchAuthorizedBlobUrl,
  type GardenExperience,
} from './community-ecosystem.api'
import './community-ecosystem.css'

function AuthorizedPhoto({ url, alt }: { url: string; alt: string }) {
  const [src, setSrc] = useState<string>('')
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    let objectUrl = ''
    fetchAuthorizedBlobUrl(url)
      .then(blobUrl => {
        if (!active) {
          URL.revokeObjectURL(blobUrl)
          return
        }
        objectUrl = blobUrl
        setSrc(blobUrl)
      })
      .catch(() => {
        if (active) setFailed(true)
      })
    return () => {
      active = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [url])

  if (failed) return <div className="kce-photo-thumb" style={{ display: 'grid', placeItems: 'center', fontSize: '0.75rem' }}>Sin acceso</div>
  if (!src) return <div className="kce-photo-thumb" style={{ display: 'grid', placeItems: 'center', fontSize: '0.75rem' }}>Cargando...</div>
  return <img className="kce-photo-thumb" src={src} alt={alt} loading="lazy" />
}

interface Props {
  communityId: string | null
  currentUserId?: string | null
  isResponsable?: boolean
  onChanged?: () => void
}

export default function ExperiencesSection({ communityId, currentUserId, isResponsable, onChanged }: Props) {
  const [items, setItems] = useState<GardenExperience[]>([])
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [expCategory, setExpCategory] = useState('TESTIMONIO')
  const [caption, setCaption] = useState('')
  const [files, setFiles] = useState<File[]>([])

  async function loadExperiences() {
    if (!communityId) return
    setLoading(true)
    setError('')
    try {
      const res = await experienceApi.list(communityId, { q, category })
      setItems(res.items)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar experiencias.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadExperiences()
  }, [communityId, category])

  if (!communityId) {
    return (
      <div className="kce-empty">
        <h3>Selecciona una comunidad</h3>
        <p>Necesitas pertenecer a una comunidad para compartir y ver experiencias del huerto.</p>
      </div>
    )
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!communityId) return
    setError('')
    setNotice('')
    const fd = new FormData()
    fd.append('title', title)
    fd.append('content', content)
    fd.append('category', expCategory)
    fd.append('caption', caption)
    files.forEach(f => fd.append('photos', f))

    try {
      await experienceApi.create(communityId, fd)
      setTitle('')
      setContent('')
      setCaption('')
      setFiles([])
      setShowForm(false)
      setNotice('Experiencia publicada. Recuerda: las fotografías sociales no otorgan Semillas de vida.')
      await loadExperiences()
      onChanged?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al publicar experiencia.')
    }
  }

  async function handleDelete(expId: string) {
    if (!communityId || !confirm('¿Deseas eliminar esta experiencia?')) return
    try {
      await experienceApi.remove(communityId, expId)
      setNotice('Experiencia eliminada.')
      await loadExperiences()
      onChanged?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar.')
    }
  }

  return (
    <div className="kce-shell">
      <div className="kce-banner kce-banner-warn">
        <strong>Espacio social de testimonios:</strong> las fotos compartidas aquí se guardan de forma privada para tu comunidad y <strong>no cuentan como evidencia agrícola ni otorgan Semillas de vida</strong> (para puntos usa la Bitácora en Mi Jardín).
      </div>

      <div className="kce-toolbar">
        <div className="kce-filters">
          <input
            className="kce-input"
            type="search"
            value={q}
            onChange={e => setQ(e.target.value)}
            placeholder="Buscar experiencias..."
            aria-label="Buscar experiencias"
          />
          <select className="kce-select" value={category} onChange={e => setCategory(e.target.value)} aria-label="Filtrar categoría">
            <option value="">Todas</option>
            <option value="TESTIMONIO">Testimonio</option>
            <option value="SIEMBRA">Siembra</option>
            <option value="COSECHA">Cosecha</option>
            <option value="APRENDIZAJE">Aprendizaje</option>
          </select>
          <button type="button" className="kce-btn kce-btn-secondary" onClick={loadExperiences}>Buscar</button>
        </div>
        <button type="button" className="kce-btn kce-btn-primary" onClick={() => setShowForm(v => !v)}>
          {showForm ? 'Cancelar' : '+ Compartir experiencia'}
        </button>
      </div>

      {error && <div className="kce-banner kce-banner-error" role="alert">{error}</div>}
      {notice && <div className="kce-banner" role="status">{notice}</div>}

      {showForm && (
        <form className="kce-form" onSubmit={handleSubmit}>
          <div className="kce-form-row">
            <label className="kce-field">
              Título
              <input className="kce-input" value={title} onChange={e => setTitle(e.target.value)} required minLength={4} placeholder="Ej. Primera cosecha de manzanilla" />
            </label>
            <label className="kce-field">
              Categoría
              <select className="kce-select" value={expCategory} onChange={e => setExpCategory(e.target.value)}>
                <option value="TESTIMONIO">Testimonio</option>
                <option value="SIEMBRA">Siembra</option>
                <option value="COSECHA">Cosecha</option>
                <option value="APRENDIZAJE">Aprendizaje</option>
              </select>
            </label>
          </div>
          <label className="kce-field">
            Relato de tu experiencia
            <textarea className="kce-textarea" value={content} onChange={e => setContent(e.target.value)} required minLength={10} placeholder="Cuenta qué aprendiste o cómo creció tu huerto..." />
          </label>
          <div className="kce-form-row">
            <label className="kce-field">
              Fotografías (JPG, PNG o WebP · máx. 4 fotos de 4 MB)
              <input
                className="kce-input"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={e => setFiles(Array.from(e.target.files ?? []).slice(0, 4))}
              />
            </label>
            <label className="kce-field">
              Pie de foto (opcional)
              <input className="kce-input" value={caption} onChange={e => setCaption(e.target.value)} placeholder="Ej. Cama elevada de la Sierra" />
            </label>
          </div>
          <button type="submit" className="kce-btn kce-btn-primary" style={{ alignSelf: 'flex-end' }}>
            Publicar experiencia
          </button>
        </form>
      )}

      {loading ? (
        <p>Cargando experiencias...</p>
      ) : items.length === 0 ? (
        <div className="kce-empty">
          <h3>Aún no hay experiencias publicadas</h3>
          <p>Comparte una historia o fotografía de tu huerto para inspirar a tu comunidad.</p>
        </div>
      ) : (
        <div className="kce-grid">
          {items.map(exp => (
            <article className="kce-card" key={exp.id}>
              <div className="kce-card-header">
                <h3 className="kce-card-title">{exp.title}</h3>
                <span className="kce-badge">{exp.category}</span>
              </div>
              <div className="kce-meta">
                <span>Por {exp.author.name}</span>
                <span>{new Date(exp.createdAt).toLocaleDateString('es-EC')}</span>
              </div>
              <p style={{ margin: '8px 0', whiteSpace: 'pre-wrap' }}>{exp.content}</p>
              {exp.photos.length > 0 && (
                <div className="kce-photo-grid">
                  {exp.photos.map(photo => (
                    <AuthorizedPhoto key={photo.id} url={photo.authorizedUrl} alt={photo.caption || exp.title} />
                  ))}
                </div>
              )}
              {(exp.authorId === currentUserId || isResponsable) && (
                <div className="kce-actions-row">
                  <button type="button" className="kce-btn kce-btn-danger" onClick={() => handleDelete(exp.id)}>
                    Eliminar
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
