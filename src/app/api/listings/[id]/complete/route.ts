import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { notify } from '@/lib/notify'

export const dynamic = 'force-dynamic'

// POST /api/listings/[id]/complete - Marcar venta completada (comprador confirma)
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Debes iniciar sesión' }, { status: 401 })
    const { id } = await params

    const listing = await db.listing.findUnique({ where: { id } })
    if (!listing) return NextResponse.json({ error: 'Anuncio no encontrado' }, { status: 404 })

    const updated = await db.listing.update({
      where: { id },
      data: { status: 'vendido' },
    })

    // Notificar al vendedor
    if (listing.userId) {
      await notify(listing.userId, {
        type: 'system',
        title: '¡Venta completada! 🎉',
        body: `"${listing.title}" fue marcado como vendido.`,
        link: '/',
      })
    }

    return NextResponse.json({ ok: true, listing: updated })
  } catch { return NextResponse.json({ error: 'Error' }, { status: 500 }) }
}
