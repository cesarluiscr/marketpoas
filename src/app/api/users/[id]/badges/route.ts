import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

// GET /api/users/[id]/badges - Badges de actividad del vendedor
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  try {
    // Contar actividad del usuario
    const [listings, soldListings, reviews, conversations, messages] = await Promise.all([
      db.listing.count({ where: { userId: id } }),
      db.listing.count({ where: { userId: id, status: 'vendido' } }),
      db.review.findMany({ where: { toUserId: id }, select: { rating: true } }),
      db.conversation.count({ where: { OR: [{ fromUserId: id }, { toUserId: id }] } }),
      db.message.count({ where: { fromUserId: id } }),
    ])

    const avgRating = reviews.length > 0
      ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
      : 0
    const completedRate = listings > 0 ? (soldListings / listings) * 100 : 0

    const badges: { label: string; color: string; icon: string }[] = []

    // Vendedor activo (10+ anuncios)
    if (listings >= 10) {
      badges.push({ label: 'Vendedor activo', color: '#1a6b4a', icon: 'store' })
    }

    // Responde rapido (20+ mensajes)
    if (messages >= 20) {
      badges.push({ label: 'Responde rápido', color: '#1a6b4a', icon: 'message' })
    }

    // Venta completadas (50%+)
    if (completedRate >= 50 && soldListings >= 3) {
      badges.push({ label: `${Math.round(completedRate)}% ventas completadas`, color: '#d4a017', icon: 'check' })
    }

    // Bien calificado (4.5+ promedio con 5+ reseñas)
    if (avgRating >= 4.5 && reviews.length >= 5) {
      badges.push({ label: 'Bien calificado', color: '#d4a017', icon: 'star' })
    }

    // Verificado (KYC)
    const user = await db.user.findUnique({ where: { id }, select: { kycStatus: true } })
    if (user?.kycStatus === 'verificado') {
      badges.push({ label: 'Identidad verificada', color: '#1a6b4a', icon: 'shield' })
    }

    // Nivel (gamificacion)
    let level = 'Novato'
    let levelColor = '#0a3d2e60'
    const points = listings * 10 + soldListings * 50 + reviews.length * 5 + messages * 2
    if (points >= 500) { level = 'Vendedor destacado'; levelColor = '#d4a017' }
    else if (points >= 200) { level = 'Vecino activo'; levelColor = '#1a6b4a' }
    else if (points >= 50) { level = 'Colaborador'; levelColor = '#1a6b4a' }

    return NextResponse.json({
      badges,
      level: { label: level, color: levelColor, points },
      stats: { listings, soldListings, avgRating, totalReviews: reviews.length, conversations, messages },
    })
  } catch {
    return NextResponse.json({ badges: [], level: { label: 'Novato', color: '#0a3d2e60', points: 0 }, stats: {} })
  }
}
