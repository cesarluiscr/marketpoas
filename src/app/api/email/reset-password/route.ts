import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { hashPassword } from '@/lib/password'
import { rateLimit, getClientIp } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

// POST /api/email/reset-password - Confirmar codigo + nueva contrasena
export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request)
    const rl = rateLimit(`reset:${ip}`, 5, 600)
    if (!rl.ok) {
      return NextResponse.json(
        { error: `Demasiados intentos. Intenta en ${rl.retryAfter / 60 | 0} min.` },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } }
      )
    }

    const body = await request.json()
    const { email, code, newPassword } = body
    const emailNorm = (email || '').toString().toLowerCase().trim()

    if (!emailNorm || !code || !newPassword) {
      return NextResponse.json({ error: 'Email, código y nueva contraseña requeridos' }, { status: 400 })
    }
    if (typeof newPassword !== 'string' || newPassword.length < 6) {
      return NextResponse.json({ error: 'La nueva contraseña debe tener mínimo 6 caracteres' }, { status: 400 })
    }

    const user = await db.user.findUnique({
      where: { email: emailNorm },
      select: { id: true, passwordResetCode: true, passwordResetExpires: true },
    })
    if (!user || !user.passwordResetCode || !user.passwordResetExpires) {
      return NextResponse.json({ error: 'Solicita un código primero' }, { status: 400 })
    }
    if (new Date() > user.passwordResetExpires) {
      return NextResponse.json({ error: 'El código expiró. Solicita uno nuevo.' }, { status: 400 })
    }
    if (user.passwordResetCode !== String(code)) {
      return NextResponse.json({ error: 'Código incorrecto' }, { status: 400 })
    }

    // Actualizar contraseña y limpiar codigo
    await db.user.update({
      where: { id: user.id },
      data: {
        passwordHash: hashPassword(newPassword),
        passwordResetCode: null,
        passwordResetExpires: null,
      },
    })

    return NextResponse.json({ ok: true, message: 'Contraseña actualizada ✅ Ya puedes iniciar sesión' })
  } catch (error) {
    console.error('Reset password error:', error)
    return NextResponse.json({ error: 'Error' }, { status: 500 })
  }
}
