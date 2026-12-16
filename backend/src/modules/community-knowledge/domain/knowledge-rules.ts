export const KNOWLEDGE_CATEGORIES = [
  'SABER_TRADICIONAL',
  'PRACTICA_CULTIVO',
  'USO_PLANTAS',
  'GUIA_COMUNITARIA',
] as const

export type KnowledgeCategory = (typeof KNOWLEDGE_CATEGORIES)[number]

export const KNOWLEDGE_HEALTH_DISCLAIMER =
  'Contenido educativo e intercultural. Los saberes tradicionales y recursos comunitarios no sustituyen la orientación, diagnóstico ni prescripción de un profesional de la salud.'

export class KnowledgeError extends Error {
  constructor(
    public readonly code: 'VALIDATION_ERROR' | 'FORBIDDEN' | 'NOT_FOUND',
    message: string,
    public readonly statusCode: number
  ) {
    super(message)
  }
}

export function sanitizeKnowledgeText(input: unknown): string {
  if (typeof input !== 'string') return ''
  return input
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
}

export function normalizeKnowledgeCategory(value: unknown): KnowledgeCategory {
  const upper = typeof value === 'string' ? value.trim().toUpperCase() : ''
  return (KNOWLEDGE_CATEGORIES as readonly string[]).includes(upper)
    ? (upper as KnowledgeCategory)
    : 'SABER_TRADICIONAL'
}

export function normalizeProposedOrigin(value: unknown): 'TRADITIONAL_TESTIMONY' | 'COMMUNITY_PROPOSAL' {
  // Nunca permitir que el cliente elija MSP_VALIDATED directamente.
  const upper = typeof value === 'string' ? value.trim().toUpperCase() : ''
  return upper === 'COMMUNITY_PROPOSAL' ? 'COMMUNITY_PROPOSAL' : 'TRADITIONAL_TESTIMONY'
}

export function validateKnowledgeInput(input: {
  title?: unknown
  summary?: unknown
  content?: unknown
  source?: unknown
}) {
  const title = sanitizeKnowledgeText(input.title)
  const summary = sanitizeKnowledgeText(input.summary)
  const content = sanitizeKnowledgeText(input.content)
  const source = sanitizeKnowledgeText(input.source)

  if (title.length < 4 || title.length > 150) {
    throw new KnowledgeError('VALIDATION_ERROR', 'El título debe tener entre 4 y 150 caracteres.', 400)
  }
  if (summary.length < 10 || summary.length > 400) {
    throw new KnowledgeError('VALIDATION_ERROR', 'El resumen debe tener entre 10 y 400 caracteres.', 400)
  }
  if (content.length < 20 || content.length > 6000) {
    throw new KnowledgeError('VALIDATION_ERROR', 'El contenido debe tener entre 20 y 6000 caracteres.', 400)
  }
  if (source.length < 3 || source.length > 300) {
    throw new KnowledgeError('VALIDATION_ERROR', 'La fuente o referencia del saber es obligatoria.', 400)
  }
  return { title, summary, content, source }
}
