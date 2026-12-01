import { db } from '@/lib/db'
import { hashPassword } from '@/lib/password'
import crypto from 'crypto'

const ADMIN_EMAIL = process.env.ADMIN_EMAIL?.trim() || 'admin@marketpoas.cr'
const ADMIN_NAME = process.env.ADMIN_NAME?.trim() || 'Administrador MarketPoás'
// La contraseña se lee de ADMIN_PASSWORD. Si no esta definida, se genera una aleatoria
// y se muestra UNA SOLA VEZ en la consola.
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD?.trim() || crypto.randomBytes(12).toString('base64url')

async function main() {
  console.log('Creando usuario administrador...')

  const existing = await db.user.findUnique({ where: { email: ADMIN_EMAIL } })
  if (existing) {
    await db.user.update({
      where: { id: existing.id },
      data: {
        role: 'admin',
        passwordHash: hashPassword(ADMIN_PASSWORD),
        name: ADMIN_NAME,
      },
    })
    console.log(`✓ Admin actualizado: ${ADMIN_EMAIL}`)
  } else {
    await db.user.create({
      data: {
        email: ADMIN_EMAIL,
        name: ADMIN_NAME,
        role: 'admin',
        passwordHash: hashPassword(ADMIN_PASSWORD),
        kycStatus: 'verificado',
      },
    })
    console.log(`✓ Admin creado: ${ADMIN_EMAIL}`)
  }

  console.log('')
  console.log('Credenciales del administrador:')
  console.log('  Email:      ' + ADMIN_EMAIL)
  console.log('  Contraseña: ' + ADMIN_PASSWORD)
  if (!process.env.ADMIN_PASSWORD) {
    console.log('  (contraseña generada aleatoriamente - guardala en un lugar seguro)')
  }
  console.log('')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await db.$disconnect()
  })
