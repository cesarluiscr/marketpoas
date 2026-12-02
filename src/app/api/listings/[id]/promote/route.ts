import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { rateLimit } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

// POST /api/listings/[id]/promote - Promocionar anuncio (gratis, 7 días)
// Rate limit: 1 promocion por listing cada 30 dias (no destacar el mismo continuamente)
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Debes iniciar sesión' }, { status: 401 })
    const userId = (session.user as any).id

    const listing = await db.listing.findUnique({ where: { id } })
    if (!listing) return NextResponse.json({ error: 'Anuncio no encontrado' }, { status: 404 })
    if (listing.userId !== userId) return NextResponse.json({ error: 'Sin permiso' }, { status: 403 })

    // Si ya esta promovido y no ha expirado, no permitir nueva promocion
    if (listing.promoted && listing.promotedUntil && new Date(listing.promotedUntil) > new Date()) {
      return NextResponse.json(
        { error: 'Este anuncio ya está destacado hasta ' + new Date(listing.promotedUntil).toLocaleDateString('es-CR') },
        { status: 400 }
      )
    }

    // Rate limit: 1 promocion por listing cada 30 dias
    const rl = rateLimit(`promote:${userId}:${id}`, 1, 30 * 86400)
    if (!rl.ok) {
      return NextResponse.json(
        { error: 'Ya destacaste este anuncio en los últimos 30 días.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } }
      )
    }

    const until = new Date()
    until.setDate(until.getDate() + 7) // 7 días

    const updated = await db.listing.update({
      where: { id },
      data: { promoted: true, promotedUntil: until },
    })
    return NextResponse.json({ listing: updated })
  } catch {
    return NextResponse.json({ error: 'Error al promocionar' }, { status: 500 })
  }
}
