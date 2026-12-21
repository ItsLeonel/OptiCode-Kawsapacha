const steps = ['cleaning', 'drying-start', 'drying-end', 'packaging', 'storage']
export function invalidField(field: string, message: string): never {
  throw Object.assign(new Error(message), { code: 'VALIDATION_ERROR', details: { [field]: message } })
}

export function calendarDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value + 'T00:00:00Z')
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

interface Source {
  performedDate: string
  plotIndex: number | null
}
interface Stage extends Source {
  details: string
}

export function validateStage(
  details: Record<string, unknown>, when: string, plot: number | null,
  harvest: Source | null, history: Stage[],
) {
  if (!harvest) invalidField('sourceHarvestId', 'Selecciona una cosecha vigente de este huerto.')
  if (plot !== harvest.plotIndex) invalidField('plotIndex', 'Conserva el espacio de la cosecha de origen.')
  if (when < harvest.performedDate) invalidField('performedDate', 'La etapa no puede anteceder a su cosecha.')
  const completed = new Set<string>()
  for (const event of history) {
    const previous = JSON.parse(event.details)
    if (previous.sourceHarvestId !== details.sourceHarvestId) continue
    completed.add(previous.postharvestStep)
    if (when < event.performedDate) invalidField('performedDate', 'La fecha no puede ser anterior a las etapas registradas.')
  }
  const next = steps.find(step => !completed.has(step))
  if (!next || next !== details.postharvestStep) {
    invalidField('postharvestStep', next ? 'Revisa la secuencia. Registra primero la etapa pendiente.' : 'Este lote ya está completo.')
  }
  if (next === 'drying-start' && details.method !== 'shade') invalidField('method', 'Selecciona secado a la sombra.')
  const required = (field: string, message: string) => {
    const value = details[field]
    if (typeof value !== 'string' || !value.trim() || value.length > 300) invalidField(field, message)
  }
  if (next === 'packaging') {
    required('batchCode', 'Indica el código del lote.')
    if (details.packageDate !== when) invalidField('packageDate', 'Usa la fecha de la actividad para el empaquetado.')
    if (!calendarDate(details.expiryDate) || details.expiryDate <= when) {
      invalidField('expiryDate', 'Indica una caducidad válida posterior al empaquetado.')
    }
    required('storageLabel', 'Registra las indicaciones de la etiqueta.')
  }
  if (next === 'storage') required('storagePlace', 'Indica dónde se almacenó el lote.')
}
