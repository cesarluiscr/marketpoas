import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { notify } from '@/lib/notify'

export const dynamic = 'force-dynamic'

// GET /api/cron/stale-photos - Recordatorio de anuncios sin actualizar en 30+ dias
export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  const expected = `Bearer ${process.env.CRON_SECRET || 'marketpoas-cron-2026'}`
  if (authHeader !== expected) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    const stale = await db.listing.findMany({
      where: {
        status: 'activo',
        updatedAt: { lt: cutoff },
        userId: { not: null },
      },
      select: { id: true, title: true, userId: true, updatedAt: true },
      take: 30,
    })

    let notified = 0
    for (const l of stale) {
      if (!l.userId) continue
      await notify(l.userId, {
        type: 'system',
        title: 'Actualiza tu anuncio 📸',
        body: `"${l.title}" lleva 30+ días sin actualizar. ¿Sigue disponible? Actualiza las fotos para vender más rápido.`,
        link: `/?listing=${l.id}`,
      })
      notified++
    }

    return NextResponse.json({ ok: true, reviewed: stale.length, notified })
  } catch { return NextResponse.json({ error: 'Error' }, { status: 500 }) }
}
