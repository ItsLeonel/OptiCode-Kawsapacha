/** Datos editables y reglas puras de un recurso de bodega comunitaria; sin tipos del ORM. */
export const RESOURCE_CATEGORIES = ['TOOL', 'IMPLEMENT', 'SEED', 'FERTILIZER', 'SUPPLY'] as const
export type ResourceCategory = (typeof RESOURCE_CATEGORIES)[number]

export const RESOURCE_CATEGORY_LABELS: Record<ResourceCategory, string> = {
  TOOL: 'Herramienta',
  IMPLEMENT: 'Implemento',
  SEED: 'Semilla / Esqueje',
  FERTILIZER: 'Abono',
  SUPPLY: 'Otro insumo / Cosecha',
}

export const RESOURCE_STATUSES = ['DISPONIBLE', 'EN_USO', 'MANTENIMIENTO', 'AGOTADO'] as const
export type ResourceStatus = (typeof RESOURCE_STATUSES)[number]

export interface ResourceInput {
  name: string
  category: string
  quantity: number
  unit: string
  status: string
  description: string
}

export function validateResourceInput(
  input: Partial<Record<keyof ResourceInput, unknown>>,
  isPartial = false
): { valid: boolean; errors: Record<string, string>; firstError?: string } {
  const errors: Record<string, string> = {}

  if (!isPartial || input.name !== undefined) {
    const name = typeof input.name === 'string' ? input.name.trim() : ''
    if (name.length < 2 || name.length > 120) {
      errors['name'] = 'El nombre del recurso debe tener entre 2 y 120 caracteres.'
    }
  }

  if (!isPartial || input.category !== undefined) {
    const category = typeof input.category === 'string' ? input.category.trim().toUpperCase() : ''
    if (!(RESOURCE_CATEGORIES as readonly string[]).includes(category)) {
      errors['category'] =
        'Categoría inválida. Usa: Herramienta (TOOL), Implemento (IMPLEMENT), Semilla (SEED), Abono (FERTILIZER) u Otro insumo (SUPPLY).'
    }
  }

  if (!isPartial || input.quantity !== undefined) {
    const qty = Number(input.quantity)
    const min = isPartial ? 0 : 1
    if (!Number.isFinite(qty) || !Number.isInteger(qty) || qty < min || qty > 1_000_000) {
      errors['quantity'] = isPartial
        ? 'La cantidad debe ser un número entero entre 0 y 1 000 000.'
        : 'La cantidad inicial debe ser un número entero mayor o igual a 1.'
    }
  }

  if (!isPartial || input.unit !== undefined) {
    const unit = typeof input.unit === 'string' ? input.unit.trim() : ''
    if (unit.length < 1 || unit.length > 30) {
      errors['unit'] = 'Indica una unidad válida (entre 1 y 30 caracteres, p. ej. unidades, kg, L, sacos).'
    }
  }

  if (input.status !== undefined) {
    const status = typeof input.status === 'string' ? input.status.trim().toUpperCase() : ''
    if (!(RESOURCE_STATUSES as readonly string[]).includes(status)) {
      errors['status'] =
        'Estado inválido. Opciones permitidas: DISPONIBLE, EN_USO, MANTENIMIENTO o AGOTADO.'
    }
  }

  if (input.description !== undefined) {
    const desc = typeof input.description === 'string' ? input.description : ''
    if (desc.length > 500) {
      errors['description'] = 'La descripción no puede superar los 500 caracteres.'
    }
  }

  const messages = Object.values(errors)
  return { valid: messages.length === 0, errors, firstError: messages[0] }
}
