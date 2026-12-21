// Prueba de regresión de HU-034 para Kawsapacha, versión 2.
// Ubicación prevista: frontend/tests/poscosecha-visitante.unit.spec.ts
// Desde frontend: npm run test:unit -- tests/poscosecha-visitante.unit.spec.ts

import { expect, test } from '@playwright/test'
import { applyJournalCommand, emptyJournal } from '../src/features/my-garden/journal/journal'
import { calculateProgress } from '../src/features/my-garden/journal/progress'
import type { GardenActivity } from '../src/features/my-garden/journal/activities'

test('El total del visitante incluye la limpieza, aunque no otorgue semillas', () => {
  const journal = emptyJournal()
  journal.plants = [{
    id: 'menta',
    name: 'Menta',
    latin: 'Mentha',
    plot: 0,
    date: '2026-10-01',
    plantedOn: '2026-10-01',
    photo: '',
    photoId: 'foto-ejemplo',
  }]

  const harvest: GardenActivity = {
    id: 'cosecha',
    gardenId: journal.gardenId,
    type: 'harvest',
    target: { kind: 'plant', plantId: 'menta', plot: 0 },
    responsible: 'Ana',
    date: '2026-11-10',
    createdAt: '2026-11-10T12:00:00Z',
    notes: 'Cosecha parcial de hojas',
    details: { harvestMode: 'partial', hoursWorked: 1, quantity: 50, unit: 'g' },
    photoIds: [],
    validation: 'local-v1',
  }
  const cleaning: GardenActivity = {
    ...harvest,
    id: 'limpieza',
    type: 'postharvest',
    target: { kind: 'plot', plot: 0 },
    date: '2026-11-11',
    createdAt: '2026-11-11T12:00:00Z',
    notes: 'Limpieza del lote',
    details: { sourceHarvestId: harvest.id, postharvestStep: 'cleaning', hoursWorked: 0.5 },
  }

  const first = applyJournalCommand(journal, { id: 'registro-1', type: 'activity', activity: harvest })
  const both = applyJournalCommand(first, { id: 'registro-2', type: 'activity', activity: cleaning })

  expect(both.activities).toHaveLength(2)
  expect(calculateProgress(first, 'Ana')).toMatchObject({
    points: 20, completedActivitiesTotal: 1, totalHoursWorked: 1,
  })
  expect(calculateProgress(both, 'Ana')).toMatchObject({
    points: 20, completedActivitiesTotal: 2, totalHoursWorked: 1.5,
  })

  const corrected = applyJournalCommand(both, {
    id: 'anulacion-1', type: 'activity-void', activityId: cleaning.id,
    reason: 'Limpieza registrada por error', at: '2026-11-12T10:00:00Z',
  })
  expect(calculateProgress(corrected, 'Ana')).toMatchObject({
    points: 20, completedActivitiesTotal: 1, totalHoursWorked: 1,
  })
})
