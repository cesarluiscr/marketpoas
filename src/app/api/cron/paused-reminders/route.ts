import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { notify } from '@/lib/notify'

export const dynamic = 'force-dynamic'

// GET /api/cron/paused-reminders
// Para cada listing pausado hace mas de 7 dias, notifica al dueno para reactivarlo.
export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  const expected = `Bearer ${process.env.CRON_SECRET || 'marketpoas-cron-2026'}`
  if (authHeader !== expected) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  }
  try {
    const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // 7 dias
    const paused = await db.listing.findMany({
      where: {
        status: 'pausado',
        createdAt: { lt: cutoff },
        userId: { not: null },
      },
      select: { id: true, title: true, userId: true, createdAt: true },
      take: 50,
    })

    let notified = 0
    for (const l of paused) {
      if (!l.userId) continue
      await notify(l.userId, {
        type: 'system',
        title: 'Tu anuncio sigue pausado',
        body: `"${l.title}" lleva pausado más de 7 días. ¿Quieres reactivarlo?`,
        link: `/?listing=${l.id}`,
      })
      notified++
    }

    return NextResponse.json({ ok: true, reviewed: paused.length, notified })
  } catch (error) {
    console.error('Paused reminders cron error:', error)
    return NextResponse.json({ error: 'Error' }, { status: 500 })
  }
}
