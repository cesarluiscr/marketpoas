import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { generate6DigitCode, sendVerificationEmail } from '@/lib/email'
import { rateLimit, getClientIp } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

// POST /api/email/forgot-password - Solicitar codigo de reseteo por email
// No requiere sesion (al contrario de verify-email)
export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request)
    const rl = rateLimit(`forgot:${ip}`, 3, 600)  // 3 por IP cada 10 min
    if (!rl.ok) {
      return NextResponse.json(
        { error: `Demasiadas solicitudes. Intenta en ${rl.retryAfter / 60 | 0} min.` },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } }
      )
    }

    const body = await request.json()
    const email = (body.email || '').toString().toLowerCase().trim()
    if (!email) return NextResponse.json({ error: 'Email requerido' }, { status: 400 })

    const user = await db.user.findUnique({
      where: { email },
      select: { id: true, email: true, passwordHash: true },
    })

    // Por seguridad: no revelar si el email existe o no
    if (!user || !user.passwordHash) {
      return NextResponse.json({
        ok: true,
        message: 'Si el email existe, te enviaremos un código.',
      })
    }

    // Generar codigo y guardar
    const code = generate6DigitCode()
    const expires = new Date(Date.now() + 15 * 60 * 1000)
    await db.user.update({
      where: { id: user.id },
      data: {
        passwordResetCode: code,
        passwordResetExpires: expires,
      },
    })

    // Enviar email (o devolver codigo demo)
    const result = await sendVerificationEmail(user.email!, code, 'reset-password')
    if (!result.ok) {
      return NextResponse.json({ error: 'No se pudo enviar el email' }, { status: 500 })
    }

    return NextResponse.json({
      ok: true,
      demo: result.demo,
      devCode: result.demo ? code : undefined,
      message: result.demo
        ? 'Se generó un código. Revisa el cuadro de abajo para verlo.'
        : 'Si el email existe, te enviaremos un código.',
    })
  } catch (error) {
    console.error('Forgot password error:', error)
    return NextResponse.json({ error: 'Error' }, { status: 500 })
  }
}
