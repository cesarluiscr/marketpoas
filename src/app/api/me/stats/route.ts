import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export const dynamic = 'force-dynamic'

// GET /api/me/stats - Estadisticas del vendedor logueado
export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Sin sesión' }, { status: 401 })
    }
    const userId = (session.user as any).id as string

    // Stats globales
    const totalListings = await db.listing.count({ where: { userId } })
    const activeListings = await db.listing.count({ where: { userId, status: 'activo' } })
    const soldListings = await db.listing.count({ where: { userId, status: 'vendido' } })
    const pausedListings = await db.listing.count({ where: { userId, status: 'pausado' } })

    // Vistas totales
    const viewsAgg = await db.listing.aggregate({
      where: { userId },
      _sum: { views: true },
    })
    const totalViews = viewsAgg._sum.views ?? 0

    // Ofertas recibidas
    const totalOffers = await db.offer.count({ where: { toUserId: userId } })
    const pendingOffers = await db.offer.count({ where: { toUserId: userId, status: 'pendiente' } })
    const acceptedOffers = await db.offer.count({ where: { toUserId: userId, status: 'aceptada' } })

    // Favoritos recibidos (cantidad de listings favoritos por otros)
    const favoriteAgg = await db.favorite.findMany({
      where: { listing: { userId } },
      select: { listingId: true },
    })
    const totalFavorites = favoriteAgg.length

    // Resenas
    const reviews = await db.review.findMany({
      where: { toUserId: userId },
      select: { rating: true },
    })
    const totalReviews = reviews.length
    const avgRating = totalReviews > 0
      ? reviews.reduce((s, r) => s + r.rating, 0) / totalReviews
      : 0

    // Top 5 listings por vistas
    const topListings = await db.listing.findMany({
      where: { userId },
      orderBy: { views: 'desc' },
      take: 5,
      select: { id: true, title: true, views: true, status: true, price: true, imageUrl: true },
    })

    // Vistas por listing (para grafico simple)
    const listingsViews = await db.listing.findMany({
      where: { userId, status: 'activo' },
      orderBy: { views: 'desc' },
      take: 10,
      select: { id: true, title: true, views: true },
    })

    return NextResponse.json({
      totalListings,
      activeListings,
      soldListings,
      pausedListings,
      totalViews,
      totalOffers,
      pendingOffers,
      acceptedOffers,
      totalFavorites,
      totalReviews,
      avgRating,
      topListings,
      listingsViews,
    })
  } catch (error) {
    console.error('Stats error:', error)
    return NextResponse.json({ error: 'Error' }, { status: 500 })
  }
}
