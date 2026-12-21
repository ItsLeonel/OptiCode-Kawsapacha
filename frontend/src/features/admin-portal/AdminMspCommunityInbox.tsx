import { useEffect, useState } from 'react'
import { request } from '../../shared/api/transport'
import { AdminPanel, EmptyState, ValueBadge } from './admin-ui'

interface MspForumReport {
  id: string
  communityName?: string
  targetType: string
  reason: string
  status: string
  threadTitle?: string | null
  replyExcerpt?: string | null
  reporter?: { name: string }
  createdAt: string
}

interface MspKnowledgeProposal {
  id: string
  communityName?: string
  title: string
  summary: string
  source: string
  originType: string
  reviewStatus: string
  author?: { name: string }
  createdAt: string
}

interface MspTalentRequest {
  id: string
  userName?: string
  communityName?: string
  name: string
  description: string
  status: string
  hasEvidence: boolean
  evidenceNotes?: string | null
  createdAt: string
}

export default function AdminMspCommunityInbox() {
  const [section, setSection] = useState<'reports' | 'knowledge' | 'talents'>('reports')
  const [reports, setReports] = useState<MspForumReport[]>([])
  const [proposals, setProposals] = useState<MspKnowledgeProposal[]>([])
  const [talents, setTalents] = useState<MspTalentRequest[]>([])
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')

  async function loadAll() {
    setLoading(true)
    setError('')
    try {
      const [r, k, t] = await Promise.all([
        request<{ reports: MspForumReport[] }>('/api/admin/msp/forum-reports'),
        request<{ proposals: MspKnowledgeProposal[] }>('/api/admin/msp/knowledge-proposals'),
        request<{ talents: MspTalentRequest[] }>('/api/admin/msp/talents'),
      ])
      setReports(r.reports ?? [])
      setProposals(k.proposals ?? [])
      setTalents(t.talents ?? [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar bandejas comunitarias MSP.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAll()
  }, [])

  async function resolveReport(reportId: string, decision: 'RESOLVED_HIDDEN' | 'DISMISSED') {
    const resolutionNote = prompt(`Nota de resolución MSP para ${decision}:`)
    if (!resolutionNote?.trim()) return
    setMsg('')
    setError('')
    try {
      await request(`/api/admin/msp/forum-reports/${reportId}/resolve`, {
        method: 'POST',
        body: JSON.stringify({ decision, resolutionNote }),
      })
      setMsg('Reporte del foro resuelto y auditado.')
      await loadAll()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al resolver reporte.')
    }
  }

  async function reviewKnowledge(id: string, decision: 'VALIDATED' | 'NEEDS_CHANGES' | 'REJECTED') {
    const reviewNote =
      decision === 'VALIDATED'
        ? prompt('Nota de validación MSP (opcional):') || 'Validado por personal MSP.'
        : prompt(`Motivo para ${decision} (mínimo 5 caracteres):`)
    if (decision !== 'VALIDATED' && !reviewNote?.trim()) return
    setMsg('')
    setError('')
    try {
      await request(`/api/admin/msp/knowledge-proposals/${id}/review`, {
        method: 'POST',
        body: JSON.stringify({ decision, reviewNote }),
      })
      setMsg('Decisión sobre saber comunitario registrada.')
      await loadAll()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al revisar saber.')
    }
  }

  async function reviewTalent(id: string, decision: 'CERTIFIED' | 'REJECTED' | 'REVOKED') {
    const reason = prompt(`Motivo auditado para ${decision} (mínimo 5 caracteres):`)
    if (!reason?.trim()) return
    setMsg('')
    setError('')
    try {
      await request(`/api/admin/msp/talents/${id}/review`, {
        method: 'POST',
        body: JSON.stringify({ decision, reason }),
      })
      setMsg(`Talento actualizado a ${decision} con historial verificable.`)
      await loadAll()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al revisar talento.')
    }
  }

  return (
    <AdminPanel
      icon="shield"
      title="Bandejas comunitarias MSP (Foro, Saberes y Talentos)"
      subtitle="Moderación escalada del foro, validación de saberes comunitarios y certificación verificable de talentos (C-03 / C-11)"
    >
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
        <button type="button" onClick={() => setSection('reports')} style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid #cbd5e0', background: section === 'reports' ? '#276749' : '#fff', color: section === 'reports' ? '#fff' : '#2d3748', fontWeight: 700, cursor: 'pointer' }}>
          Reportes del foro ({reports.length})
        </button>
        <button type="button" onClick={() => setSection('knowledge')} style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid #cbd5e0', background: section === 'knowledge' ? '#276749' : '#fff', color: section === 'knowledge' ? '#fff' : '#2d3748', fontWeight: 700, cursor: 'pointer' }}>
          Saberes propuestos ({proposals.length})
        </button>
        <button type="button" onClick={() => setSection('talents')} style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid #cbd5e0', background: section === 'talents' ? '#276749' : '#fff', color: section === 'talents' ? '#fff' : '#2d3748', fontWeight: 700, cursor: 'pointer' }}>
          Certificación de talentos ({talents.length})
        </button>
      </div>

      {msg && <p style={{ color: '#276749', fontWeight: 600 }}>{msg}</p>}
      {error && <p style={{ color: '#c53030', fontWeight: 600 }}>{error}</p>}
      {loading && <p>Cargando bandejas MSP...</p>}

      {!loading && section === 'reports' && (
        reports.length === 0 ? (
          <EmptyState title="Sin reportes del foro" detail="No hay reportes pendientes o escalados de las comunidades." />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {reports.map(r => (
              <div key={r.id} style={{ padding: '12px', border: '1px solid #e2e8f0', borderRadius: 8, background: '#f8fafc' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
                  <strong>{r.communityName || 'Comunidad'} · {r.threadTitle || r.replyExcerpt || r.targetType}</strong>
                  <ValueBadge tone={r.status === 'PENDING' || r.status === 'ESCALATED_MSP' ? 'gold' : 'green'}>{r.status}</ValueBadge>
                </div>
                <p style={{ margin: '4px 0', fontSize: '0.85rem' }}>Motivo: {r.reason} (por {r.reporter?.name || 'Integrante'})</p>
                {(r.status === 'PENDING' || r.status === 'ESCALATED_MSP') && (
                  <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                    <button type="button" onClick={() => resolveReport(r.id, 'RESOLVED_HIDDEN')} style={{ fontSize: '0.78rem', padding: '4px 10px', borderRadius: 6, border: 'none', background: '#c53030', color: '#fff', cursor: 'pointer' }}>Ocultar contenido</button>
                    <button type="button" onClick={() => resolveReport(r.id, 'DISMISSED')} style={{ fontSize: '0.78rem', padding: '4px 10px', borderRadius: 6, border: '1px solid #cbd5e0', background: '#fff', cursor: 'pointer' }}>Desestimar</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )
      )}

      {!loading && section === 'knowledge' && (
        proposals.length === 0 ? (
          <EmptyState title="Sin propuestas de saberes" detail="Cuando los integrantes propongan saberes comunitarios aparecerán aquí." />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {proposals.map(p => (
              <div key={p.id} style={{ padding: '12px', border: '1px solid #e2e8f0', borderRadius: 8, background: '#f8fafc' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
                  <strong>{p.title} · {p.communityName}</strong>
                  <ValueBadge tone={p.reviewStatus === 'VALIDATED' ? 'green' : p.reviewStatus === 'REJECTED' ? 'red' : 'gold'}>{p.reviewStatus}</ValueBadge>
                </div>
                <p style={{ margin: '4px 0', fontSize: '0.85rem' }}>{p.summary}</p>
                <small style={{ color: '#4a5568' }}>Fuente: {p.source} · Autor: {p.author?.name || 'Integrante'}</small>
                <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                  <button type="button" onClick={() => reviewKnowledge(p.id, 'VALIDATED')} style={{ fontSize: '0.78rem', padding: '4px 10px', borderRadius: 6, border: 'none', background: '#276749', color: '#fff', cursor: 'pointer' }}>✓ Validar MSP</button>
                  <button type="button" onClick={() => reviewKnowledge(p.id, 'NEEDS_CHANGES')} style={{ fontSize: '0.78rem', padding: '4px 10px', borderRadius: 6, border: '1px solid #d69e2e', background: '#fffff0', cursor: 'pointer' }}>Pedir correcciones</button>
                  <button type="button" onClick={() => reviewKnowledge(p.id, 'REJECTED')} style={{ fontSize: '0.78rem', padding: '4px 10px', borderRadius: 6, border: '1px solid #c53030', background: '#fff5f5', color: '#c53030', cursor: 'pointer' }}>✗ Rechazar</button>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {!loading && section === 'talents' && (
        talents.length === 0 ? (
          <EmptyState title="Sin solicitudes de talentos" detail="Aquí aparecerán las solicitudes de certificación enviadas por integrantes." />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {talents.map(t => (
              <div key={t.id} style={{ padding: '12px', border: '1px solid #e2e8f0', borderRadius: 8, background: '#f8fafc' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
                  <strong>{t.name} — {t.userName} ({t.communityName})</strong>
                  <ValueBadge tone={t.status === 'CERTIFIED' ? 'green' : t.status === 'REJECTED' || t.status === 'REVOKED' ? 'red' : 'gold'}>{t.status}</ValueBadge>
                </div>
                {t.description && <p style={{ margin: '4px 0', fontSize: '0.85rem' }}>{t.description}</p>}
                {t.evidenceNotes && <small style={{ color: '#4a5568' }}>Respaldo: {t.evidenceNotes}</small>}
                <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                  {t.status !== 'CERTIFIED' && (
                    <button type="button" onClick={() => reviewTalent(t.id, 'CERTIFIED')} style={{ fontSize: '0.78rem', padding: '4px 10px', borderRadius: 6, border: 'none', background: '#276749', color: '#fff', cursor: 'pointer' }}>✓ Certificar</button>
                  )}
                  {t.status === 'PENDING_REVIEW' && (
                    <button type="button" onClick={() => reviewTalent(t.id, 'REJECTED')} style={{ fontSize: '0.78rem', padding: '4px 10px', borderRadius: 6, border: '1px solid #c53030', background: '#fff5f5', color: '#c53030', cursor: 'pointer' }}>✗ Rechazar</button>
                  )}
                  {t.status === 'CERTIFIED' && (
                    <button type="button" onClick={() => reviewTalent(t.id, 'REVOKED')} style={{ fontSize: '0.78rem', padding: '4px 10px', borderRadius: 6, border: '1px solid #c53030', background: '#fff5f5', color: '#c53030', cursor: 'pointer' }}>Revocar certificación</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      )}
    </AdminPanel>
  )
}
