import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export const dynamic = 'force-dynamic'

// POST /api/referrals - Registrar una referencia (invitacion)
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Debes iniciar sesión' }, { status: 401 })
    const body = await request.json()
    const { refUserId } = body
    if (!refUserId) return NextResponse.json({ error: 'refUserId requerido' }, { status: 400 })

    // Contar cuantas referencias tiene el usuario
    const referrer = await db.user.findUnique({
      where: { id: refUserId },
      select: { id: true, name: true },
    })
    if (!referrer) return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 })

    // Registrar notificacion de referencia
    await db.notification.create({
      data: {
        userId: refUserId,
        type: 'system',
        title: 'Nueva invitación aceptada 🎉',
        body: `${(session.user as any).name || 'Alguien'} se unió a MarketPoás por tu invitación.`,
        link: '/',
      },
    })

    return NextResponse.json({ ok: true, message: 'Referencia registrada' })
  } catch { return NextResponse.json({ error: 'Error' }, { status: 500 }) }
}

// GET /api/referrals - Contar referencias del usuario
export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ count: 0 })
    const count = await db.notification.count({
      where: {
        type: 'system',
        title: { contains: 'invitación' },
      },
    })
    return NextResponse.json({ count })
  } catch { return NextResponse.json({ count: 0 }) }
}
