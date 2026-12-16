import { useEffect, useState, type FormEvent } from 'react'
import {
  memberProfileApi,
  type MemberProfile,
} from './community-ecosystem.api'
import './community-ecosystem.css'

interface Props {
  communityId: string | null
  userId: string | null
  onClose: () => void
}

const TALENT_STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  DECLARED: { label: 'Declarado (sin certificar)', cls: 'kce-badge-muted' },
  PENDING_REVIEW: { label: 'En revisión MSP', cls: 'kce-badge-gold' },
  CERTIFIED: { label: '✓ Certificado MSP', cls: 'kce-badge-msp' },
  REJECTED: { label: 'Rechazado MSP', cls: 'kce-badge-warn' },
  REVOKED: { label: 'Revocado MSP', cls: 'kce-badge-warn' },
}

export default function MemberProfileModal({ communityId, userId, onClose }: Props) {
  const [profile, setProfile] = useState<MemberProfile | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [showTalentForm, setShowTalentForm] = useState(false)
  const [talentName, setTalentName] = useState('')
  const [talentDesc, setTalentDesc] = useState('')
  const [evidenceNotes, setEvidenceNotes] = useState('')
  const [requestCert, setRequestCert] = useState(true)
  const [evidenceFile, setEvidenceFile] = useState<File | null>(null)

  async function loadProfile() {
    if (!communityId || !userId) return
    setLoading(true)
    setError('')
    try {
      const res = await memberProfileApi.getProfile(communityId, userId)
      setProfile(res.profile)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar ficha de integrante.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProfile()
  }, [communityId, userId])

  async function handleAddTalent(e: FormEvent) {
    e.preventDefault()
    if (!communityId) return
    setError('')
    setNotice('')
    const fd = new FormData()
    fd.append('name', talentName)
    fd.append('description', talentDesc)
    fd.append('evidenceNotes', evidenceNotes)
    fd.append('requestCertification', String(requestCert))
    if (evidenceFile) fd.append('evidence', evidenceFile)

    try {
      await memberProfileApi.declareTalent(communityId, fd)
      setTalentName('')
      setTalentDesc('')
      setEvidenceNotes('')
      setEvidenceFile(null)
      setShowTalentForm(false)
      setNotice(
        requestCert
          ? 'Solicitud de certificación enviada al panel MSP. No se mostrará como certificado hasta su aprobación real.'
          : 'Talento autodeclarado registrado en tu perfil.'
      )
      await loadProfile()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al registrar talento.')
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Perfil de integrante y talentos"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(12, 26, 17, 0.72)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 12,
        zIndex: 1100,
      }}
    >
      <div
        className="kce-card"
        onClick={e => e.stopPropagation()}
        style={{ width: 'min(740px, 100%)', maxHeight: '90vh', overflowY: 'auto' }}
      >
        <div className="kce-card-header">
          <div>
            <h2 style={{ margin: 0, color: '#173d26' }}>
              {profile ? profile.name : 'Perfil comunitario'}
            </h2>
            {profile && (
              <div className="kce-meta" style={{ marginTop: 4 }}>
                <span className="kce-badge">Rol comunitario: {profile.roleInCommunity}</span>
                <span className="kce-badge kce-badge-muted">Rol global: {profile.globalRole}</span>
                <span className="kce-badge kce-badge-gold">Nivel: {profile.levelInfo.level}</span>
              </div>
            )}
          </div>
          <button type="button" className="kce-btn kce-btn-secondary" onClick={onClose}>
            Cerrar
          </button>
        </div>

        {error && <div className="kce-banner kce-banner-error">{error}</div>}
        {notice && <div className="kce-banner">{notice}</div>}

        {loading || !profile ? (
          <p>{loading ? 'Cargando ficha...' : 'No se pudo cargar la ficha.'}</p>
        ) : (
          <div className="kce-shell">
            <section className="kce-card">
              <div className="kce-card-header">
                <strong>Ruta de saberes (Mi camino verde)</strong>
                <span className="kce-badge kce-badge-gold">
                  {profile.levelInfo.points} Semillas de vida
                </span>
              </div>
              <div className="kce-progress-track" style={{ margin: '6px 0' }}>
                <div className="kce-progress-fill" style={{ width: `${profile.levelInfo.progressPercent}%` }} />
              </div>
              <div className="kce-meta">
                <span>Nivel actual: <strong>{profile.levelInfo.level}</strong></span>
                {profile.levelInfo.nextLevel ? (
                  <span>Faltan {profile.levelInfo.remaining} Semillas para {profile.levelInfo.nextLevel}</span>
                ) : (
                  <span>Nivel máximo alcanzado</span>
                )}
                <span>Insignias ganadas: {profile.badges.length}</span>
              </div>
              <p style={{ fontSize: '0.78rem', color: '#5c6659', margin: '6px 0 0' }}>
                {profile.levelInfo.thresholdsNote}
              </p>
            </section>

            <section className="kce-list">
              <div className="kce-card-header">
                <h3 className="kce-card-title">Talentos y acreditaciones ({profile.talents.length})</h3>
                {profile.isSelf && (
                  <button type="button" className="kce-btn kce-btn-primary" onClick={() => setShowTalentForm(v => !v)}>
                    {showTalentForm ? 'Cancelar' : '+ Declarar / Solicitar certificación'}
                  </button>
                )}
              </div>

              {showTalentForm && profile.isSelf && (
                <form className="kce-form" onSubmit={handleAddTalent}>
                  <label className="kce-field">
                    Nombre del talento o habilidad
                    <input
                      className="kce-input"
                      value={talentName}
                      onChange={e => setTalentName(e.target.value)}
                      required
                      minLength={3}
                      placeholder="Ej. Herbolaria andina, Compostaje orgánico, Partería tradicional"
                    />
                  </label>
                  <label className="kce-field">
                    Descripción de experiencia
                    <textarea
                      className="kce-textarea"
                      value={talentDesc}
                      onChange={e => setTalentDesc(e.target.value)}
                      placeholder="Describe brevemente tu práctica o formación..."
                    />
                  </label>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.88rem' }}>
                    <input
                      type="checkbox"
                      checked={requestCert}
                      onChange={e => setRequestCert(e.target.checked)}
                    />
                    Enviar a revisión de <strong>ADMIN_MSP</strong> para certificación verificable (C-03)
                  </label>
                  {requestCert && (
                    <div className="kce-form-row">
                      <label className="kce-field">
                        Evidencia (JPG, PNG, WebP o PDF · máx. 5 MB)
                        <input
                          className="kce-input"
                          type="file"
                          accept="image/jpeg,image/png,image/webp,application/pdf"
                          onChange={e => setEvidenceFile(e.target.files?.[0] ?? null)}
                        />
                      </label>
                      <label className="kce-field">
                        Nota de respaldo
                        <input
                          className="kce-input"
                          value={evidenceNotes}
                          onChange={e => setEvidenceNotes(e.target.value)}
                          placeholder="Ej. Certificado de taller comunitario / aval local"
                        />
                      </label>
                    </div>
                  )}
                  <button type="submit" className="kce-btn kce-btn-primary" style={{ alignSelf: 'flex-end' }}>
                    Registrar talento
                  </button>
                </form>
              )}

              {profile.talents.length === 0 ? (
                <div className="kce-empty">
                  Aún no hay talentos registrados para este integrante.
                </div>
              ) : (
                profile.talents.map(t => {
                  const meta = TALENT_STATUS_LABELS[t.status] ?? { label: t.status, cls: 'kce-badge-muted' }
                  return (
                    <article className="kce-card" key={t.id}>
                      <div className="kce-card-header">
                        <strong>{t.name}</strong>
                        <span className={`kce-badge ${meta.cls}`}>{meta.label}</span>
                      </div>
                      {t.description && <p style={{ margin: '4px 0' }}>{t.description}</p>}
                      {t.reviewReason && (
                        <p className="kce-meta">Decisión MSP: {t.reviewReason}</p>
                      )}
                      {t.history.length > 0 && (
                        <details style={{ marginTop: 6, fontSize: '0.8rem', color: '#4d5c4e' }}>
                          <summary>Historial verificable ({t.history.length})</summary>
                          <ul style={{ margin: '6px 0 0 18px', padding: 0 }}>
                            {t.history.map(h => (
                              <li key={h.id}>
                                {new Date(h.createdAt).toLocaleDateString('es-EC')}: {h.fromStatus} → <strong>{h.toStatus}</strong> ({h.reason})
                              </li>
                            ))}
                          </ul>
                        </details>
                      )}
                    </article>
                  )
                })
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  )
}
