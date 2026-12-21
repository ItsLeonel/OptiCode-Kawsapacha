import { test, expect } from '@playwright/test'
import { validateAuth, toAuthSubmission } from '../src/features/auth/auth'
import { INFORMATION_SOURCES, LEGAL_DOCUMENTS, LEGAL_VERSIONS } from '../src/shared/legal/legal-documents'
import { ACTIVITY_TYPES, validateActivity, type GardenActivity } from '../src/features/my-garden/journal/activities'
import { LOCAL_POINTS, calculateProgress } from '../src/features/my-garden/journal/progress'
import { emptyJournal } from '../src/features/my-garden/journal/journal'
import type { GardenPlant } from '../src/features/my-garden/garden'

test('registro exige términos, datos personales y reglas del foro con mensajes claros', () => {
  const base = {
    name: 'María Pérez',
    email: 'maria@example.ec',
    password: 'Password123',
    confirmPassword: 'Password123',
    termsAccepted: false,
    privacyAccepted: false,
    forumRulesAccepted: false,
  }
  const errors = validateAuth(base, 'register')
  expect(errors.termsAccepted).toContain('términos')
  expect(errors.privacyAccepted).toContain('datos personales')
  expect(errors.forumRulesAccepted).toContain('foro')

  const valid = validateAuth({
    ...base,
    termsAccepted: true,
    privacyAccepted: true,
    forumRulesAccepted: true,
  }, 'register')
  expect(Object.keys(valid)).toHaveLength(0)

  const payload = toAuthSubmission({
    ...base,
    termsAccepted: true,
    privacyAccepted: true,
    forumRulesAccepted: true,
  }, 'register')
  expect(payload).toMatchObject({
    mode: 'register',
    termsAccepted: true,
    privacyAccepted: true,
    forumRulesAccepted: true,
  })
})

test('documentos legales y fuentes de información están completos y versionados', () => {
  expect(LEGAL_DOCUMENTS.terms.version).toBe(LEGAL_VERSIONS.terms)
  expect(LEGAL_DOCUMENTS.privacy.clauses.length).toBeGreaterThanOrEqual(4)
  expect(LEGAL_DOCUMENTS.forumRules.clauses.length).toBeGreaterThanOrEqual(5)
  expect(INFORMATION_SOURCES.some(s => s.id === 'msp-2017')).toBe(true)
  expect(INFORMATION_SOURCES.some(s => s.id === 'iso-25010-2023')).toBe(true)
})

test('baño de las plantas, horas trabajadas y progreso V2 funcionan correctamente', () => {
  expect(ACTIVITY_TYPES.plant_bath).toBe('Baño de las plantas')
  expect(LOCAL_POINTS.plant_bath).toBe(8)

  const plant: GardenPlant = {
    id: 'p-1',
    name: 'Manzanilla',
    latin: 'Matricaria chamomilla',
    plot: 0,
    photo: '',
    date: '2026-10-01',
    plantedOn: '2026-10-01',
  }
  const make = (overrides: Partial<GardenActivity>): GardenActivity => ({
    id: 'a-1',
    gardenId: 'g-1',
    type: 'plant_bath',
    date: '2026-10-15',
    responsible: 'Ana',
    target: { kind: 'plant', plantId: 'p-1', plot: 0 },
    notes: 'Baño foliar suave',
    photoIds: [],
    details: { hoursWorked: 1.5, bathPreparation: 'infusion-manzanilla' },
    createdAt: '2026-10-15T12:00:00Z',
    validation: 'local-v1',
    ...overrides,
  })

  expect(validateActivity(make({}), [plant])).toBeNull()
  expect(validateActivity(make({ target: { kind: 'garden' } }), [plant])).toContain('planta registrada')
  expect(validateActivity(make({ details: { hoursWorked: 0 } }), [plant])).toContain('0.25 y 16')
  expect(validateActivity(make({ details: { hoursWorked: 20 } }), [plant])).toContain('0.25 y 16')

  const journal = {
    ...emptyJournal(),
    gardenId: 'g-1',
    plants: [plant],
    activities: [
      make({ id: 'a-1', date: '2026-10-15', details: { hoursWorked: 1.5 } }),
      make({ id: 'a-2', date: '2026-10-16', type: 'watering', details: { hoursWorked: 0.75 } }),
    ],
  }
  const progress = calculateProgress(journal, 'Ana')
  expect(progress.points).toBe(13)
  expect(progress.completedActivitiesTotal).toBe(2)
  expect(progress.totalHoursWorked).toBe(2.25)
})
