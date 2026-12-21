export class ManagementError extends Error {
  constructor(message: string, readonly status = 400, readonly field?: string) {
    super(message)
  }
}

type Input = Record<string, unknown>

function text(input: Input, key: string, limit: number, required = false) {
  const value = input[key] ?? ''
  if (typeof value !== 'string' || value.trim().length > limit || (required && !value.trim())) {
    throw new ManagementError('Revisa el campo. ' + (required ? 'Es obligatorio. ' : '') + 'Máximo ' + limit + ' caracteres.', 400, key)
  }
  return value.trim()
}

export function gardenDecision(input: Input) {
  const action = input.action
  if (action !== 'APPROVED' && action !== 'REJECTED') {
    throw new ManagementError('Selecciona aprobar o rechazar el huerto.', 400, 'action')
  }
  const reason = text(input, 'reason', 500)
  if (action === 'REJECTED' && !reason) {
    throw new ManagementError('Explica el motivo del rechazo para que el responsable pueda corregirlo.', 400, 'reason')
  }
  const expected = text(input, 'updatedAt', 35)
  if (expected && !Number.isFinite(Date.parse(expected))) {
    throw new ManagementError('Actualiza la ficha antes de revisar el huerto.', 400, 'updatedAt')
  }
  return { action, reason, expected: expected ? new Date(expected) : undefined }
}

// Lista explícita de campos editables. Los identificadores y estados los fija el servidor.
export function speciesFields(input: Input) {
  const name = text(input, 'name', 100, true)
  const latinName = text(input, 'latinName', 150, true)
  const sourceLabel = text(input, 'sourceLabel', 500, true)
  const sourceUrl = text(input, 'sourceUrl', 1500)
  if (sourceUrl && !/^https?:\/\//i.test(sourceUrl)) {
    throw new ManagementError('La dirección de la fuente debe comenzar con https:// o http://.', 400, 'sourceUrl')
  }
  if (sourceUrl) {
    try { new URL(sourceUrl) } catch {
      throw new ManagementError('La dirección de la fuente es inválida.', 400, 'sourceUrl')
    }
  }
  if (!Array.isArray(input.regions) || !input.regions.length ||
      !input.regions.every(r => ['costa', 'sierra', 'oriente', 'galapagos'].includes(r))) {
    throw new ManagementError('Escoge al menos una región del Ecuador.', 400, 'regions')
  }
  return {
    name, latinName, sourceLabel, sourceUrl,
    regions: JSON.stringify([...new Set(input.regions)]),
    family: text(input, 'family', 200),
    description: text(input, 'description', 2500),
    medicinalProperties: text(input, 'medicinalProperties', 2500),
    preparation: text(input, 'preparation', 2500),
    contraindications: text(input, 'contraindications', 2500),
    careNotes: text(input, 'careNotes', 2500),
    altitude: text(input, 'altitude', 150),
    provinces: text(input, 'provinces', 600),
    cycleCategory: text(input, 'cycleCategory', 150),
    traditionalClassification: text(input, 'traditionalClassification', 250),
    regionalNote: text(input, 'regionalNote', 1500),
  }
}
