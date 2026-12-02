import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { rateLimit } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

// POST /api/listings/[id]/renew - Renovar anuncio (mover al principio)
// Rate limit: 1 renovacion por listing cada 24h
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

    // Rate limit: 1 renovacion por listing cada 24h
    const rl = rateLimit(`renew:${userId}:${id}`, 1, 86400)
    if (!rl.ok) {
      return NextResponse.json(
        { error: `Ya renovaste este anuncio hoy. Inténtalo de nuevo en ${rl.retryAfter / 3600 | 0}h.` },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } }
      )
    }

    // Renovar: actualizar fecha de creación a ahora
    const updated = await db.listing.update({
      where: { id },
      data: {
        createdAt: new Date(),
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // extiende 30 dias
      },
    })
    return NextResponse.json({ listing: updated })
  } catch {
    return NextResponse.json({ error: 'Error al renovar' }, { status: 500 })
  }
}
