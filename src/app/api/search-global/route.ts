import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

// GET /api/search-global?q=texto
// Busca en anuncios, comercios, eventos y tablon de la municipalidad.
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const q = searchParams.get('q')?.trim()
  if (!q || q.length < 2) {
    return NextResponse.json({ listings: [], businesses: [], events: [], bulletins: [] })
  }

  try {
    const [listings, businesses, events, bulletins] = await Promise.all([
      db.listing.findMany({
        where: {
          status: 'activo',
          OR: [
            { title: { contains: q, mode: 'insensitive' } },
            { description: { contains: q, mode: 'insensitive' } },
          ],
        },
        select: { id: true, title: true, price: true, type: true, category: true, location: true, imageUrl: true },
        take: 5,
      }),
      db.business.findMany({
        where: {
          OR: [
            { name: { contains: q, mode: 'insensitive' } },
            { description: { contains: q, mode: 'insensitive' } },
          ],
        },
        select: { id: true, name: true, category: true, location: true, verified: true },
        take: 3,
      }),
      db.event.findMany({
        where: {
          OR: [
            { title: { contains: q, mode: 'insensitive' } },
            { description: { contains: q, mode: 'insensitive' } },
          ],
        },
        select: { id: true, title: true, date: true, location: true },
        take: 3,
      }),
      db.bulletin.findMany({
        where: {
          OR: [
            { title: { contains: q, mode: 'insensitive' } },
            { content: { contains: q, mode: 'insensitive' } },
          ],
        },
        select: { id: true, title: true, priority: true },
        take: 3,
      }),
    ])

    return NextResponse.json({ listings, businesses, events, bulletins })
  } catch (error) {
    console.error('Search global error:', error)
    return NextResponse.json({ listings: [], businesses: [], events: [], bulletins: [] })
  }
}
