import bcrypt from 'bcryptjs'
import crypto from 'crypto'

const LEGACY_SALT = 'marketpoas-salt-2026'
const BCRYPT_ROUNDS = 10

// Hash moderno con bcrypt (salt unico por usuario, generado por bcrypt)
export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, BCRYPT_ROUNDS)
}

// Verificar contraseña:
// - Soporta hashes nuevos de bcrypt ($2a$ / $2b$ / $2y$)
// - Soporta hashes legacy SHA-256 (cuentas existentes antes de la migracion)
//   Los hashes legacy se migran a bcrypt en el primer login exitoso.
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  if (!hash) return false
  // Bcrypt
  if (hash.startsWith('$2a$') || hash.startsWith('$2b$') || hash.startsWith('$2y$')) {
    try {
      return await bcrypt.compare(password, hash)
    } catch {
      return false
    }
  }
  // Legacy SHA-256 con salt estatico (cuentas antiguas)
  const legacyHash = crypto.createHash('sha256').update(LEGACY_SALT + password).digest('hex')
  return legacyHash === hash
}

// ¿Es un hash legacy que deberia migrarse a bcrypt?
export function isLegacyHash(hash: string): boolean {
  if (!hash) return false
  return !(hash.startsWith('$2a$') || hash.startsWith('$2b$') || hash.startsWith('$2y$'))
}
