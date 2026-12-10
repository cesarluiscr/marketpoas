import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export const dynamic = 'force-dynamic'

// POST /api/me/verify-location - Verificar ubicacion GPS del usuario en el canton de Poas
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Debes iniciar sesión' }, { status: 401 })
    const body = await request.json()
    const { lat, lng } = body
    if (typeof lat !== 'number' || typeof lng !== 'number') {
      return NextResponse.json({ error: 'Coordenadas requeridas' }, { status: 400 })
    }

    // Coordenadas aproximadas del canton de Poas
    // Centro: 10.0746, -84.2336
    // Radio aprox: 15km
    const centerLat = 10.0746
    const centerLng = -84.2336
    const distance = Math.sqrt(
      Math.pow((lat - centerLat) * 111, 2) +
      Math.pow((lng - centerLng) * 111 * Math.cos(centerLat * Math.PI / 180), 2)
    )

    if (distance <= 20) {
      // Dentro del canton: marcar como verificado
      await db.user.update({
        where: { id: (session.user as any).id },
        data: { phoneVerified: true }, // reusamos como "verificado de Poas"
      })
      return NextResponse.json({ ok: true, verified: true, message: 'Ubicación verificada en el cantón de Poás ✅' })
    } else {
      return NextResponse.json({ ok: false, verified: false, message: 'Tu ubicación no está dentro del cantón de Poás.' })
    }
  } catch { return NextResponse.json({ error: 'Error' }, { status: 500 }) }
}
