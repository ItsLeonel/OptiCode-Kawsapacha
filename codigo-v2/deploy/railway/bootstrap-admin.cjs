const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')

async function main() {
  const email = process.env.KAWSAPACHA_ADMIN_EMAIL?.trim().toLowerCase()
  const password = process.env.KAWSAPACHA_ADMIN_PASSWORD
  if (!email && !password) return
  if (!email || !password || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      Buffer.byteLength(password) < 20 || Buffer.byteLength(password) > 72 ||
      !/[a-z]/i.test(password) || !/\d/.test(password)) {
    throw new Error('Configura un correo y contraseña inicial de 20 a 72 bytes, con letras y números.')
  }
  const prisma = new PrismaClient()
  try {
    const admin = await prisma.user.findFirst({ where: { role: 'ADMIN_TECNICO' }, select: { id: true } })
    if (admin) return
    // create, not upsert: never elevate or overwrite an existing account.
    await prisma.user.create({ data: {
      name: 'Administración técnica', email, passwordHash: await bcrypt.hash(password, 12),
      role: 'ADMIN_TECNICO', isActive: true,
    } })
    console.log('Cuenta técnica inicial creada. Retira las variables de inicialización.')
  } finally {
    await prisma.$disconnect()
  }
}
main().catch(() => {
  console.error('No se pudo inicializar la cuenta técnica. Verifica las variables y que el correo no exista.')
  process.exitCode = 1
})
