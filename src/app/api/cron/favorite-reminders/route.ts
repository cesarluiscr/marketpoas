import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { notify } from '@/lib/notify'

export const dynamic = 'force-dynamic'

// GET /api/cron/favorite-reminders
// Para cada favorito guardado hace 3+ dias sin que el usuario haya abierto el anuncio,
// envia un recordatorio "El anuncio que guardaste sigue disponible".
export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  const expected = `Bearer ${process.env.CRON_SECRET || 'marketpoas-cron-2026'}`
  if (authHeader !== expected) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  }
  try {
    const cutoff = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000) // 3 dias
    const favorites = await db.favorite.findMany({
      where: {
        createdAt: { lt: cutoff },
        listing: { status: 'activo' },
      },
      select: {
        userId: true,
        listingId: true,
        listing: { select: { title: true, price: true } },
      },
      take: 50,
    })

    let notified = 0
    for (const f of favorites) {
      await notify(f.userId, {
        type: 'favorite',
        title: 'Tu anuncio guardado sigue disponible',
        body: `"${f.listing.title}" (₡${f.listing.price.toLocaleString('es-CR')}) sigue disponible. ¡No te lo pierdas!`,
        link: `/?listing=${f.listingId}`,
      })
      notified++
    }

    return NextResponse.json({ ok: true, reviewed: favorites.length, notified })
  } catch (error) {
    console.error('Favorite reminders cron error:', error)
    return NextResponse.json({ error: 'Error' }, { status: 500 })
  }
}
