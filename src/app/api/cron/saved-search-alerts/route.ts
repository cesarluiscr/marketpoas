import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { notify } from '@/lib/notify'

export const dynamic = 'force-dynamic'

// GET /api/cron/saved-search-alerts
// Para cada SavedSearch con lastNotifiedAt > 7 dias, busca listings nuevos
// que coincidan y notifica al usuario. Marcado con CRON_SECRET.
export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  const expected = `Bearer ${process.env.CRON_SECRET || 'marketpoas-cron-2026'}`
  if (authHeader !== expected) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  }
  try {
    // Buscar saved searches notificables (no notificadas en 24h)
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000) // notificar max 1/dia
    const savedSearches = await db.savedSearch.findMany({
      where: {
        lastNotifiedAt: { lt: cutoff },
      },
      take: 50,
    })

    let notified = 0
    for (const ss of savedSearches) {
      // Construir filtro de busqueda
      const where: any = {
        status: 'activo',
        createdAt: { gt: ss.lastNotifiedAt ?? new Date(0) },
      }
      if (ss.type) where.type = ss.type
      if (ss.category) where.category = ss.category
      if (ss.location) where.location = ss.location
      if (ss.search) {
        where.title = { contains: ss.search, mode: 'insensitive' }
      }
      if (ss.minPrice) where.price = { ...where.price, gte: ss.minPrice }
      if (ss.maxPrice) where.price = { ...where.price, lte: ss.maxPrice }

      const matches = await db.listing.findMany({
        where,
        take: 20,
        orderBy: { createdAt: 'desc' },
      })

      if (matches.length > 0) {
        // Notificar al usuario
        await notify(ss.userId, {
          type: 'favorite',
          title: `${matches.length} nuevo(s) anuncio(s) coinciden con tu búsqueda "${ss.name}"`,
          body: matches[0].title + (matches.length > 1 ? ` y ${matches.length - 1} más` : ''),
          link: `/?search=${encodeURIComponent(ss.search || '')}&category=${ss.category || 'todas'}&type=${ss.type || 'todas'}`,
        })
        notified++
      }

      // Marcar como notificada (independiente de si encontro o no)
      await db.savedSearch.update({
        where: { id: ss.id },
        data: { lastNotifiedAt: new Date() },
      })
    }

    return NextResponse.json({
      ok: true,
      reviewed: savedSearches.length,
      notified,
      message: `${notified} usuarios notificados de nuevas coincidencias.`,
    })
  } catch (error) {
    console.error('Saved search alerts cron error:', error)
    return NextResponse.json({ error: 'Error' }, { status: 500 })
  }
}
