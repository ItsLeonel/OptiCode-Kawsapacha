import 'dotenv/config'
import bcrypt from 'bcryptjs'
import { PrismaClient } from '@prisma/client'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Prisma } from '@prisma/client'

const regionalSpecies = JSON.parse(readFileSync(join(__dirname, 'regional-species.json'), 'utf8')) as Array<Prisma.MedicinalCatalogUncheckedCreateInput>

const TECHNICAL_ADMINS = [
  {
    name: 'Administrador Técnico 1',
    email: 'admin1@mail.com',
    password: 'Password123',
  },
  {
    name: 'Administrador Técnico 2',
    email: 'admin2@mail.com',
    password: 'Password123',
  },
] as const

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Actualizando el catálogo medicinal regional…')
  for (const entry of regionalSpecies) {
    const { id, ...fields } = entry
    // Las decisiones y ediciones del MSP sobreviven a despliegues y reinicios.
    const previous = await prisma.medicinalCatalog.findUnique({ where: { id }, select: { managedAt: true, retiredAt: true } })
    if (previous?.managedAt || previous?.retiredAt) continue
    // Los ocho IDs históricos se mantienen intactos; ningún registro cultivado se elimina.
    await prisma.medicinalCatalog.upsert({
      where: { id },
      update: fields,
      create: { id, ...fields },
    })
    console.log('   ✓ ' + entry.name)
  }
  console.log('Catálogo sincronizado: ' + regionalSpecies.length + ' fichas.')

  // El catálogo y las misiones se pueden sincronizar en producción, pero las
  // cuentas con credenciales de demostración solo son para entornos locales.
  if (process.env.NODE_ENV === 'production') {
    console.log('🔐 Producción: se omiten las cuentas administrativas de demostración.')
  } else {
    console.log('🔐 Verificando cuentas ADMIN_TECNICO base…')
    for (const admin of TECHNICAL_ADMINS) {
      const passwordHash = await bcrypt.hash(admin.password, 10)
      await prisma.user.upsert({
        where: { email: admin.email },
        update: {},
        create: {
          name: admin.name,
          email: admin.email,
          passwordHash,
          role: 'ADMIN_TECNICO',
          isActive: true,
        },
      })
      console.log('   ✓ ' + admin.email + ' (ADMIN_TECNICO)')
    }
  }

  console.log('🎯 Sincronizando misiones y retos agroecológicos V2…')
  const MISSION_DEFINITIONS = [
    {
      code: 'care',
      title: 'Raíces cuidadas',
      description: 'Riego documentado en tres fechas distintas.',
      targetValue: 3,
      icon: '💧',
    },
    {
      code: 'observer',
      title: 'Mirada atenta',
      description: 'Seguimiento con fotografía en tres fechas distintas.',
      targetValue: 3,
      icon: '🔍',
    },
    {
      code: 'lunar-cycle',
      title: 'Ciclo lunar consciente',
      description: 'Documenta tres actividades guiadas por las recomendaciones lunares.',
      targetValue: 3,
      icon: '🌙',
    },
    {
      code: 'challenge-bath',
      title: 'Sanidad herbal ancestral',
      description: 'Registra 2 baños de las plantas válidos con evidencia o notas.',
      targetValue: 2,
      icon: '🫧',
    },
    {
      code: 'challenge-postharvest',
      title: 'Cosecha y conservación sabia',
      description: 'Documenta 3 etapas de poscosecha (limpieza, secado o empaquetado).',
      targetValue: 3,
      icon: '📦',
    },
    {
      code: 'challenge-hours',
      title: 'Minga de dedicación',
      description: 'Acumula 5 horas trabajadas documentadas en tu huerto.',
      targetValue: 5,
      icon: '⏱️',
    },
    {
      code: 'challenge-integral',
      title: 'Ciclo agrícola integral',
      description: 'Completa al menos 5 tipos distintos de actividades válidas.',
      targetValue: 5,
      icon: '🌾',
    },
  ]
  for (const def of MISSION_DEFINITIONS) {
    await prisma.missionDefinition.upsert({
      where: { code: def.code },
      update: {
        title: def.title,
        description: def.description,
        targetValue: def.targetValue,
        icon: def.icon,
        status: 'PUBLISHED',
      },
      create: { ...def, status: 'PUBLISHED', version: 1 },
    })
  }
  console.log('   ✓ ' + MISSION_DEFINITIONS.length + ' misiones/retos sincronizados.')
}

main()
  .catch(error => { console.error(error); process.exitCode = 1 })
  .finally(async () => { await prisma.$disconnect() })
