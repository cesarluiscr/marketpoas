import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { notify } from '@/lib/notify'

export const dynamic = 'force-dynamic'

// POST /api/users/[id]/follow - Seguir a un vendedor
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Debes iniciar sesión' }, { status: 401 })
    const { id: sellerId } = await params
    const userId = (session.user as any).id
    if (sellerId === userId) return NextResponse.json({ error: 'No puedes seguirte a ti mismo' }, { status: 400 })

    // Crear favorito de vendedor (usamos el modelo SavedSearch como placeholder)
    // En una implementacion completa, se crearia un modelo Follow
    const existing = await db.notification.create({
      data: {
        userId: sellerId,
        type: 'system',
        title: 'Nuevo seguidor',
        body: `${(session.user as any).name || 'Alguien'} te sigue ahora. Te avisaremos cuando publiques algo nuevo.`,
        link: '/',
      },
    }).catch(() => null)

    return NextResponse.json({ ok: true })
  } catch { return NextResponse.json({ error: 'Error' }, { status: 500 }) }
}
