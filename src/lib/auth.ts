import type { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import { db } from '@/lib/db'
import { hashPassword, verifyPassword, isLegacyHash } from '@/lib/password'
import { rateLimit } from '@/lib/rate-limit'

// Rate limit para login: max 5 intentos por email cada 15 minutos (anti brute-force)
function checkLoginRate(email: string): { ok: boolean; retryAfter: number } {
  const rl = rateLimit(`login:${email.toLowerCase()}`, 5, 900)
  return { ok: rl.ok, retryAfter: rl.retryAfter }
}

export const authOptions: NextAuthOptions = {
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 días
  },
  providers: [
    CredentialsProvider({
      id: 'credentials',
      name: 'Email',
      credentials: {
        email: { label: 'Email', type: 'email', placeholder: 'tu@correo.com' },
        password: { label: 'Contraseña', type: 'password' },
        name: { label: 'Nombre', type: 'text', placeholder: 'Tu nombre' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null
        const email = credentials.email.toLowerCase().trim()
        const password = credentials.password
        const name = credentials.name?.trim()

        if (password.length < 6) return null

        // Rate limit por email (anti brute-force)
        const rl = checkLoginRate(email)
        if (!rl.ok) return null

        // Buscar usuario existente (el registro es aparte)
        const user = await db.user.findUnique({ where: { email } })

        if (!user) {
          // No existe: no se puede loguear. Debe registrarse primero.
          return null
        }

        // Cuenta sin contraseña: NO se le asigna automaticamente (era un takeover).
        // El administrador debe restablecerle la contraseña desde el panel.
        if (!user.passwordHash) {
          return null
        }

        const valid = await verifyPassword(password, user.passwordHash)
        if (!valid) return null

        // Migrar hashes legacy (SHA-256) a bcrypt en el primer login exitoso
        if (isLegacyHash(user.passwordHash)) {
          try {
            await db.user.update({
              where: { id: user.id },
              data: { passwordHash: hashPassword(password) },
            })
          } catch {
            // No bloquear el login si la migracion falla
          }
        }

        // Si se proporciono nombre y el usuario no tiene, actualizar
        let finalName = user.name
        if (name && name !== user.name && (!user.name || user.name === email.split('@')[0])) {
          try {
            const updated = await db.user.update({ where: { id: user.id }, data: { name } })
            finalName = updated.name
          } catch {
            // no bloquear login
          }
        }

        return {
          id: user.id,
          email: user.email ?? '',
          name: finalName ?? '',
          image: user.image ?? '',
          role: user.role,
        }
      },
    }),
    CredentialsProvider({
      id: 'admin',
      name: 'Administrador',
      credentials: {
        email: { label: 'Email', type: 'email', placeholder: 'admin@marketpoas.cr' },
        password: { label: 'Contraseña', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null
        const email = credentials.email.toLowerCase().trim()
        const password = credentials.password

        // Rate limit por email (anti brute-force admin)
        const rl = checkLoginRate(email)
        if (!rl.ok) return null

        const user = await db.user.findUnique({ where: { email } })
        if (!user) return null
        if (user.role !== 'admin') return null
        if (!user.passwordHash) return null

        const valid = await verifyPassword(password, user.passwordHash)
        if (!valid) return null

        // Migrar hashes legacy a bcrypt
        if (isLegacyHash(user.passwordHash)) {
          try {
            await db.user.update({
              where: { id: user.id },
              data: { passwordHash: hashPassword(password) },
            })
          } catch {}
        }

        return {
          id: user.id,
          email: user.email ?? '',
          name: user.name ?? '',
          image: user.image ?? '',
          role: user.role,
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        ;(token as any).role = (user as any).role
      }
      return token
    },
    async session({ session, token }) {
      if (session.user && token.id) {
        ;(session.user as any).id = token.id as string
        ;(session.user as any).role = (token as any).role
      }
      return session
    },
  },
  pages: {
    signIn: '/',
  },
}
