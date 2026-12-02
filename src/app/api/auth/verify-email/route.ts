import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { generate6DigitCode, sendVerificationEmail } from '@/lib/email'

export const dynamic = 'force-dynamic'

// POST /api/auth/verify-email - Solicitar codigo de verificacion de email
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Debes iniciar sesión' }, { status: 401 })
    }
    const userId = (session.user as any).id as string
    const user = await db.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, emailVerified: true },
    })
    if (!user) return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 })
    if (!user.email) return NextResponse.json({ error: 'Tu cuenta no tiene email' }, { status: 400 })
    if (user.emailVerified) {
      return NextResponse.json({ error: 'Tu email ya está verificado ✅' }, { status: 400 })
    }

    // Generar codigo de 6 digitos con expiracion 15 min
    const code = generate6DigitCode()
    const expires = new Date(Date.now() + 15 * 60 * 1000)
    await db.user.update({
      where: { id: userId },
      data: {
        emailVerifyCode: code,
        emailVerifyExpires: expires,
      },
    })

    // Enviar email (o devolver codigo demo)
    const result = await sendVerificationEmail(user.email, code, 'verify-email')
    if (!result.ok) {
      return NextResponse.json({ error: 'No se pudo enviar el email: ' + (result.error || '') }, { status: 500 })
    }

    return NextResponse.json({
      ok: true,
      demo: result.demo,
      devCode: result.demo ? code : undefined, // solo en modo demo
      message: result.demo
        ? 'Modo demo: el código se muestra en pantalla (configura RESEND_API_KEY para enviarlo por email real)'
        : 'Email enviado. Revisa tu bandeja de entrada y el código de 6 dígitos.',
    })
  } catch (error) {
    console.error('Verify email error:', error)
    return NextResponse.json({ error: 'Error al solicitar verificación' }, { status: 500 })
  }
}

// PATCH /api/auth/verify-email - Confirmar con el codigo
export async function PATCH(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Debes iniciar sesión' }, { status: 401 })
    }
    const userId = (session.user as any).id as string
    const body = await request.json()
    const { code } = body
    if (!code || String(code).length !== 6) {
      return NextResponse.json({ error: 'Código inválido (debe ser de 6 dígitos)' }, { status: 400 })
    }

    const user = await db.user.findUnique({
      where: { id: userId },
      select: { emailVerifyCode: true, emailVerifyExpires: true, emailVerified: true },
    })
    if (!user) return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 })
    if (user.emailVerified) {
      return NextResponse.json({ error: 'Tu email ya está verificado' }, { status: 400 })
    }
    if (!user.emailVerifyCode || !user.emailVerifyExpires) {
      return NextResponse.json({ error: 'No has solicitado un código. Pide uno primero.' }, { status: 400 })
    }
    if (new Date() > user.emailVerifyExpires) {
      return NextResponse.json({ error: 'El código expiró. Solicita uno nuevo.' }, { status: 400 })
    }
    if (user.emailVerifyCode !== String(code)) {
      return NextResponse.json({ error: 'Código incorrecto' }, { status: 400 })
    }

    // Marcar email como verificado
    await db.user.update({
      where: { id: userId },
      data: {
        emailVerified: new Date(),
        emailVerifyCode: null,
        emailVerifyExpires: null,
      },
    })

    return NextResponse.json({ ok: true, message: 'Email verificado ✅' })
  } catch (error) {
    console.error('Confirm verify email error:', error)
    return NextResponse.json({ error: 'Error al verificar' }, { status: 500 })
  }
}
