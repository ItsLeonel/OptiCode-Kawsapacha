import { useEffect, useState, type FormEvent } from 'react'
import {
  forumApi,
  type ForumReply,
  type ForumReport,
  type ForumThread,
} from './community-ecosystem.api'
import './community-ecosystem.css'

const CATEGORIES = [
  { value: '', label: 'Todas las categorías' },
  { value: 'CONSULTA', label: 'Consulta' },
  { value: 'SABER', label: 'Saber ancestral' },
  { value: 'PRACTICA', label: 'Práctica de cultivo' },
  { value: 'ORGANIZACION', label: 'Organización' },
  { value: 'OTRO', label: 'Otro' },
]

interface Props {
  communityId: string | null
  currentUserId?: string | null
  onChanged?: () => void
}

export default function ForumSection({ communityId, currentUserId, onChanged }: Props) {
  const [tab, setTab] = useState<'threads' | 'reports'>('threads')
  const [threads, setThreads] = useState<ForumThread[]>([])
  const [rules, setRules] = useState<string[]>([])
  const [showRules, setShowRules] = useState(false)
  const [canModerate, setCanModerate] = useState(false)
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  // Crear / editar tema
  const [showNewForm, setShowNewForm] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newContent, setNewContent] = useState('')
  const [newCategory, setNewCategory] = useState('CONSULTA')

  // Detalle de hilo
  const [selectedThread, setSelectedThread] = useState<ForumThread | null>(null)
  const [replies, setReplies] = useState<ForumReply[]>([])
  const [replyText, setReplyText] = useState('')

  // Reportes
  const [reports, setReports] = useState<ForumReport[]>([])

  async function loadThreads() {
    if (!communityId) return
    setLoading(true)
    setError('')
    try {
      const res = await forumApi.listThreads(communityId, { q, category })
      setThreads(res.items)
      setRules(res.rules)
      setCanModerate(res.canModerate)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar el foro.')
    } finally {
      setLoading(false)
    }
  }

  async function loadReports() {
    if (!communityId || !canModerate) return
    setLoading(true)
    setError('')
    try {
      const res = await forumApi.listReports(communityId)
      setReports(res.reports)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar los reportes.')
    } finally {
      setLoading(false)
    }
  }

  async function openThread(threadId: string) {
    if (!communityId) return
    setLoading(true)
    setError('')
    try {
      const res = await forumApi.getThread(communityId, threadId)
      setSelectedThread(res.thread)
      setReplies(res.replies)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo abrir la conversación.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadThreads()
  }, [communityId, category])

  useEffect(() => {
    if (tab === 'reports' && canModerate) loadReports()
  }, [tab, canModerate])

  if (!communityId) {
    return (
      <div className="kce-empty">
        <h3>Primero selecciona o crea una comunidad</h3>
        <p>El foro comunitario está aislado por comunidad para proteger tus conversaciones.</p>
      </div>
    )
  }

  async function handleCreateThread(e: FormEvent) {
    e.preventDefault()
    if (!communityId) return
    setError('')
    setNotice('')
    try {
      await forumApi.createThread(communityId, {
        title: newTitle,
        content: newContent,
        category: newCategory,
      })
      setNewTitle('')
      setNewContent('')
      setShowNewForm(false)
      setNotice('Tema publicado en el foro comunitario.')
      await loadThreads()
      onChanged?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al publicar tema.')
    }
  }

  async function handleReply(e: FormEvent) {
    e.preventDefault()
    if (!communityId || !selectedThread) return
    setError('')
    try {
      await forumApi.createReply(communityId, selectedThread.id, replyText)
      setReplyText('')
      setNotice('Respuesta publicada.')
      await openThread(selectedThread.id)
      onChanged?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al publicar respuesta.')
    }
  }

  async function handleDeleteThread(threadId: string) {
    if (!communityId || !confirm('¿Deseas eliminar lógicamente este tema?')) return
    setError('')
    try {
      await forumApi.deleteThread(communityId, threadId)
      setSelectedThread(null)
      setNotice('Tema eliminado.')
      await loadThreads()
      onChanged?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar el tema.')
    }
  }

  async function handleDeleteReply(replyId: string) {
    if (!communityId || !selectedThread || !confirm('¿Eliminar esta respuesta?')) return
    try {
      await forumApi.deleteReply(communityId, replyId)
      await openThread(selectedThread.id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar la respuesta.')
    }
  }

  async function handleModerateThread(thread: ForumThread, nextStatus: 'OPEN' | 'CLOSED' | 'HIDDEN') {
    if (!communityId) return
    const reason = prompt(`Motivo de moderación para cambiar a ${nextStatus}:`)
    if (!reason?.trim()) return
    try {
      await forumApi.moderateThread(communityId, thread.id, { status: nextStatus, reason })
      setNotice(`Tema actualizado a ${nextStatus} con registro auditado.`)
      await openThread(thread.id)
      await loadThreads()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al moderar tema.')
    }
  }

  async function handleReport(targetType: 'THREAD' | 'REPLY', id: string) {
    if (!communityId) return
    const reason = prompt('Describe brevemente el motivo del reporte (mínimo 5 caracteres):')
    if (!reason?.trim()) return
    try {
      await forumApi.report(communityId, {
        targetType,
        threadId: targetType === 'THREAD' ? id : undefined,
        replyId: targetType === 'REPLY' ? id : undefined,
        reason,
      })
      setNotice('Reporte enviado al moderador comunitario.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo enviar el reporte.')
    }
  }

  async function handleResolveReport(reportId: string, decision: 'RESOLVED_HIDDEN' | 'DISMISSED' | 'ESCALATED_MSP') {
    if (!communityId) return
    const resolutionNote = prompt(`Nota de resolución para ${decision}:`)
    if (!resolutionNote?.trim()) return
    try {
      await forumApi.resolveReport(communityId, reportId, { decision, resolutionNote })
      setNotice('Reporte resuelto y auditado.')
      await loadReports()
      await loadThreads()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al resolver reporte.')
    }
  }

  return (
    <div className="kce-shell">
      <div className="kce-toolbar">
        <div className="kce-tabs" role="tablist" aria-label="Vistas del foro">
          <button
            type="button"
            role="tab"
            className="kce-tab"
            aria-selected={tab === 'threads'}
            onClick={() => {
              setTab('threads')
              setSelectedThread(null)
            }}
          >
            Conversaciones ({threads.length})
          </button>
          {canModerate && (
            <button
              type="button"
              role="tab"
              className="kce-tab"
              aria-selected={tab === 'reports'}
              onClick={() => setTab('reports')}
            >
              Moderación y reportes
            </button>
          )}
        </div>
        <div className="kce-actions-row" style={{ marginTop: 0 }}>
          <button type="button" className="kce-btn kce-btn-secondary" onClick={() => setShowRules(v => !v)}>
            Reglas de participación
          </button>
          {tab === 'threads' && !selectedThread && (
            <button type="button" className="kce-btn kce-btn-primary" onClick={() => setShowNewForm(v => !v)}>
              {showNewForm ? 'Cancelar' : '+ Nuevo tema'}
            </button>
          )}
        </div>
      </div>

      {showRules && (
        <div className="kce-banner">
          <strong>Normas del foro comunitario (C-11):</strong>
          <ul style={{ margin: '6px 0 0 18px', padding: 0 }}>
            {rules.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </div>
      )}

      {error && <div className="kce-banner kce-banner-error" role="alert">{error}</div>}
      {notice && <div className="kce-banner" role="status">{notice}</div>}

      {tab === 'reports' ? (
        <div className="kce-list">
          {loading ? (
            <p>Cargando reportes...</p>
          ) : reports.length === 0 ? (
            <div className="kce-empty">No hay reportes registrados en esta comunidad.</div>
          ) : (
            reports.map(rep => (
              <article className="kce-card" key={rep.id}>
                <div className="kce-card-header">
                  <strong>{rep.targetType === 'THREAD' ? `Tema: ${rep.threadTitle ?? '—'}` : `Respuesta: "${rep.replyExcerpt ?? ''}"`}</strong>
                  <span className={`kce-badge ${rep.status === 'PENDING' ? 'kce-badge-warn' : 'kce-badge-muted'}`}>
                    {rep.status}
                  </span>
                </div>
                <p style={{ margin: '4px 0' }}>Motivo: {rep.reason}</p>
                <div className="kce-meta">
                  <span>Reportado por: {rep.reporter.name}</span>
                  <span>{new Date(rep.createdAt).toLocaleString('es-EC')}</span>
                </div>
                {rep.resolutionNote && <p className="kce-meta">Resolución: {rep.resolutionNote}</p>}
                {rep.status === 'PENDING' && (
                  <div className="kce-actions-row">
                    <button type="button" className="kce-btn kce-btn-danger" onClick={() => handleResolveReport(rep.id, 'RESOLVED_HIDDEN')}>
                      Ocultar contenido
                    </button>
                    <button type="button" className="kce-btn kce-btn-secondary" onClick={() => handleResolveReport(rep.id, 'DISMISSED')}>
                      Desestimar
                    </button>
                    <button type="button" className="kce-btn kce-btn-gold" onClick={() => handleResolveReport(rep.id, 'ESCALATED_MSP')}>
                      Escalar al MSP
                    </button>
                  </div>
                )}
              </article>
            ))
          )}
        </div>
      ) : selectedThread ? (
        <div className="kce-list">
          <button type="button" className="kce-btn kce-btn-secondary" style={{ alignSelf: 'flex-start' }} onClick={() => setSelectedThread(null)}>
            ← Volver a temas
          </button>
          <article className="kce-card">
            <div className="kce-card-header">
              <h3 className="kce-card-title">{selectedThread.title}</h3>
              <div style={{ display: 'flex', gap: 6 }}>
                <span className="kce-badge">{selectedThread.category}</span>
                <span className={`kce-badge ${selectedThread.status === 'OPEN' ? '' : 'kce-badge-warn'}`}>
                  {selectedThread.status}
                </span>
              </div>
            </div>
            <div className="kce-meta">
              <span>Por {selectedThread.author.name}</span>
              <span>{new Date(selectedThread.createdAt).toLocaleString('es-EC')}</span>
            </div>
            <p style={{ whiteSpace: 'pre-wrap', marginTop: 10 }}>{selectedThread.content}</p>
            {selectedThread.moderationNote && (
              <div className="kce-banner kce-banner-warn" style={{ marginTop: 8 }}>
                Nota de moderación: {selectedThread.moderationNote}
              </div>
            )}
            <div className="kce-actions-row">
              <button type="button" className="kce-btn kce-btn-secondary" onClick={() => handleReport('THREAD', selectedThread.id)}>
                Reportar
              </button>
              {(selectedThread.authorId === currentUserId || canModerate) && (
                <button type="button" className="kce-btn kce-btn-danger" onClick={() => handleDeleteThread(selectedThread.id)}>
                  Eliminar
                </button>
              )}
              {canModerate && selectedThread.status === 'OPEN' && (
                <button type="button" className="kce-btn kce-btn-gold" onClick={() => handleModerateThread(selectedThread, 'CLOSED')}>
                  Cerrar conversación
                </button>
              )}
              {canModerate && selectedThread.status !== 'OPEN' && (
                <button type="button" className="kce-btn kce-btn-primary" onClick={() => handleModerateThread(selectedThread, 'OPEN')}>
                  Reabrir conversación
                </button>
              )}
            </div>
          </article>

          <h4 style={{ margin: '6px 0 0' }}>Respuestas ({replies.length})</h4>
          {replies.length === 0 ? (
            <div className="kce-empty">Aún no hay respuestas en este tema. Sé la primera persona en aportar.</div>
          ) : (
            replies.map(r => (
              <article className="kce-card" key={r.id}>
                <div className="kce-meta">
                  <strong>{r.author.name}</strong>
                  <span>{new Date(r.createdAt).toLocaleString('es-EC')}</span>
                  {r.status === 'HIDDEN' && <span className="kce-badge kce-badge-warn">Oculta</span>}
                </div>
                <p style={{ whiteSpace: 'pre-wrap', margin: '8px 0 4px' }}>{r.content}</p>
                <div className="kce-actions-row">
                  <button type="button" className="kce-btn kce-btn-secondary" onClick={() => handleReport('REPLY', r.id)}>
                    Reportar
                  </button>
                  {(r.authorId === currentUserId || canModerate) && (
                    <button type="button" className="kce-btn kce-btn-danger" onClick={() => handleDeleteReply(r.id)}>
                      Eliminar
                    </button>
                  )}
                </div>
              </article>
            ))
          )}

          {selectedThread.status === 'OPEN' ? (
            <form className="kce-form" onSubmit={handleReply}>
              <label className="kce-field">
                Escribe tu respuesta
                <textarea
                  className="kce-textarea"
                  value={replyText}
                  onChange={e => setReplyText(e.target.value)}
                  placeholder="Comparte tu experiencia, consejo o pregunta con respeto..."
                  required
                  minLength={2}
                />
              </label>
              <button type="submit" className="kce-btn kce-btn-primary" style={{ alignSelf: 'flex-end' }}>
                Publicar respuesta
              </button>
            </form>
          ) : (
            <div className="kce-banner kce-banner-warn">
              Esta conversación está cerrada y no admite nuevas respuestas.
            </div>
          )}
        </div>
      ) : (
        <>
          {showNewForm && (
            <form className="kce-form" onSubmit={handleCreateThread}>
              <div className="kce-form-row">
                <label className="kce-field">
                  Título del tema
                  <input
                    className="kce-input"
                    value={newTitle}
                    onChange={e => setNewTitle(e.target.value)}
                    placeholder="Ej. ¿Cómo preparar abono orgánico en luna oscura?"
                    required
                    minLength={4}
                  />
                </label>
                <label className="kce-field">
                  Categoría
                  <select className="kce-select" value={newCategory} onChange={e => setNewCategory(e.target.value)}>
                    {CATEGORIES.filter(c => c.value).map(c => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="kce-field">
                Mensaje
                <textarea
                  className="kce-textarea"
                  value={newContent}
                  onChange={e => setNewContent(e.target.value)}
                  placeholder="Describe tu consulta, práctica o propuesta comunitaria..."
                  required
                  minLength={10}
                />
              </label>
              <button type="submit" className="kce-btn kce-btn-primary" style={{ alignSelf: 'flex-end' }}>
                Publicar tema
              </button>
            </form>
          )}

          <div className="kce-toolbar">
            <div className="kce-filters">
              <input
                className="kce-input"
                type="search"
                value={q}
                onChange={e => setQ(e.target.value)}
                placeholder="Buscar temas en el foro..."
                aria-label="Buscar temas"
              />
              <select className="kce-select" value={category} onChange={e => setCategory(e.target.value)} aria-label="Filtrar categoría">
                {CATEGORIES.map(c => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
              <button type="button" className="kce-btn kce-btn-secondary" onClick={loadThreads}>
                Buscar
              </button>
            </div>
          </div>

          {loading ? (
            <p>Cargando conversaciones...</p>
          ) : threads.length === 0 ? (
            <div className="kce-empty">
              <h3>Aún no hay temas en el foro</h3>
              <p>Inicia la primera conversación para compartir saberes, dudas y organización con tu comunidad.</p>
            </div>
          ) : (
            <div className="kce-list">
              {threads.map(t => (
                <article className="kce-card" key={t.id}>
                  <div className="kce-card-header">
                    <h3 className="kce-card-title">{t.title}</h3>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <span className="kce-badge">{t.category}</span>
                      {t.status !== 'OPEN' && <span className="kce-badge kce-badge-warn">{t.status}</span>}
                    </div>
                  </div>
                  <p style={{ margin: '4px 0 8px', color: '#394a3b' }}>{t.content.slice(0, 180)}{t.content.length > 180 ? '…' : ''}</p>
                  <div className="kce-meta" style={{ justifyContent: 'space-between' }}>
                    <span>Por {t.author.name} · {t.replyCount} respuesta(s) · {new Date(t.lastActivityAt).toLocaleDateString('es-EC')}</span>
                    <button type="button" className="kce-btn kce-btn-primary" onClick={() => openThread(t.id)}>
                      Abrir conversación
                    </button>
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
