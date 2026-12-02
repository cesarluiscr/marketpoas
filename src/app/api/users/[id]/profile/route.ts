import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

// GET /api/users/[id]/profile - Perfil publico del vendedor
// Devuelve datos publicos: nombre, fecha registro, badges verificados,
// stats (total anuncios, reseñas), anuncios activos, reseñas recibidas.
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const user = await db.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        emailVerified: true,
        phoneVerified: true,
        kycStatus: true,
        createdAt: true,
        _count: {
          select: { listings: true },
        },
      },
    })
    if (!user) return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 })

    // Anuncios activos del vendedor (publicos)
    const listings = await db.listing.findMany({
      where: { userId: id, status: 'activo' },
      select: {
        id: true, title: true, price: true, type: true,
        category: true, location: true, imageUrl: true,
        createdAt: true, views: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
    })

    // Resenas recibidas
    const reviews = await db.review.findMany({
      where: { toUserId: id },
      select: {
        id: true, rating: true, comment: true, createdAt: true,
        fromUser: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
    })

    const avgRating = reviews.length > 0
      ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
      : 0

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name || 'Vecino de Poás',
        emailVerified: !!user.emailVerified,
        phoneVerified: !!user.phoneVerified,
        kycVerified: user.kycStatus === 'verificado',
        createdAt: user.createdAt,
        totalListings: user._count.listings,
      },
      listings,
      reviews,
      avgRating,
      totalReviews: reviews.length,
    })
  } catch (error) {
    console.error('Profile error:', error)
    return NextResponse.json({ error: 'Error' }, { status: 500 })
  }
}
