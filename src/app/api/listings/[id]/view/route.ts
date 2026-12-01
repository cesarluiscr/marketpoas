import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { rateLimit, getClientIp } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

// POST /api/listings/[id]/view - Incrementar contador de vistas
// Rate limit: max 1 vista por IP+listing cada 10 minutos (frena inflation con loops)
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const ip = getClientIp(request)
    const rl = rateLimit(`view:${ip}:${id}`, 1, 600)
    if (!rl.ok) {
      // No contamos la vista si ya voto esta IP en la ventana
      return NextResponse.json({ ok: true, skipped: true })
    }
    await db.listing.update({
      where: { id },
      data: { views: { increment: 1 } },
    })
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 })
  }
}
