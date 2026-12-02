import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { generate6DigitCode, sendVerificationSms } from '@/lib/email'
import { rateLimit } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

// POST /api/me/phone/verify - Solicitar codigo SMS
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Debes iniciar sesión' }, { status: 401 })
    }
    const userId = (session.user as any).id as string

    // Rate limit: 3 por usuario cada 10 min
    const rl = rateLimit(`phone-verify:${userId}`, 3, 600)
    if (!rl.ok) {
      return NextResponse.json(
        { error: `Demasiadas solicitudes. Intenta en ${rl.retryAfter / 60 | 0} min.` },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } }
      )
    }

    const body = await request.json()
    const phone = (body.phone || '').toString().trim()
    if (!phone || phone.length < 8) {
      return NextResponse.json({ error: 'Número de teléfono inválido' }, { status: 400 })
    }

    // Generar codigo
    const code = generate6DigitCode()
    const expires = new Date(Date.now() + 15 * 60 * 1000)
    await db.user.update({
      where: { id: userId },
      data: {
        phone,
        phoneVerifyCode: code,
        phoneVerifyExpires: expires,
        phoneVerified: false,  // pendiente hasta confirmar
      },
    })

    // Enviar SMS (o devolver codigo demo)
    const result = await sendVerificationSms(phone, code)
    if (!result.ok) {
      return NextResponse.json({ error: 'No se pudo enviar el SMS: ' + (result.error || '') }, { status: 500 })
    }

    return NextResponse.json({
      ok: true,
      demo: result.demo,
      devCode: result.demo ? code : undefined,
      message: result.demo
        ? 'Modo demo: el código se muestra en pantalla (configura TWILIO_* para enviar SMS reales)'
        : 'SMS enviado. Revisa tu teléfono.',
    })
  } catch (error) {
    console.error('Phone verify error:', error)
    return NextResponse.json({ error: 'Error' }, { status: 500 })
  }
}

// PATCH /api/me/phone/verify - Confirmar codigo SMS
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
      return NextResponse.json({ error: 'Código inválido' }, { status: 400 })
    }

    const user = await db.user.findUnique({
      where: { id: userId },
      select: { phoneVerifyCode: true, phoneVerifyExpires: true, phoneVerified: true, phone: true },
    })
    if (!user || !user.phoneVerifyCode || !user.phoneVerifyExpires) {
      return NextResponse.json({ error: 'Solicita un código primero' }, { status: 400 })
    }
    if (new Date() > user.phoneVerifyExpires) {
      return NextResponse.json({ error: 'El código expiró. Solicita uno nuevo.' }, { status: 400 })
    }
    if (user.phoneVerifyCode !== String(code)) {
      return NextResponse.json({ error: 'Código incorrecto' }, { status: 400 })
    }

    // Marcar como verificado
    await db.user.update({
      where: { id: userId },
      data: {
        phoneVerified: true,
        phoneVerifyCode: null,
        phoneVerifyExpires: null,
      },
    })

    return NextResponse.json({ ok: true, message: 'Teléfono verificado ✅', phone: user.phone })
  } catch (error) {
    console.error('Phone confirm error:', error)
    return NextResponse.json({ error: 'Error' }, { status: 500 })
  }
}

// GET /api/me/phone/verify - Estado actual
export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Sin sesión' }, { status: 401 })
    }
    const userId = (session.user as any).id as string
    const user = await db.user.findUnique({
      where: { id: userId },
      select: { phone: true, phoneVerified: true },
    })
    return NextResponse.json({
      phone: user?.phone ?? null,
      phoneVerified: user?.phoneVerified ?? false,
    })
  } catch {
    return NextResponse.json({ phone: null, phoneVerified: false })
  }
}
