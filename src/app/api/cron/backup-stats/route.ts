import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

// GET /api/cron/backup-stats
// Genera un reporte diario de estado de la BD y lo guarda como notificacion del admin.
// Neon PostgreSQL tiene Point-in-Time Recovery (PITR) de 7 dias en el plan gratis,
// asi que los datos estan protegidos automaticamente. Este cron genera estadisticas
// para que el admin sepa el estado del sistema.
export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  const expected = `Bearer ${process.env.CRON_SECRET || 'marketpoas-cron-2026'}`
  if (authHeader !== expected) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  }

  try {
    const [
      totalUsers, totalListings, activeListings, totalConversations,
      totalMessages, totalOffers, totalReviews, totalFavorites,
      totalNotifications, totalReports,
    ] = await Promise.all([
      db.user.count(),
      db.listing.count(),
      db.listing.count({ where: { status: 'activo' } }),
      db.conversation.count(),
      db.message.count(),
      db.offer.count(),
      db.review.count(),
      db.favorite.count(),
      db.notification.count(),
      db.report.count(),
    ])

    // Encontrar al admin para enviarle el reporte
    const admin = await db.user.findFirst({
      where: { role: 'admin' },
      select: { id: true },
    })

    if (admin) {
      await db.notification.create({
        data: {
          userId: admin.id,
          type: 'system',
          title: '📊 Reporte diario del sistema',
          body: `Usuarios: ${totalUsers} | Anuncios: ${activeListings}/${totalListings} | Chats: ${totalConversations} | Mensajes: ${totalMessages} | Ofertas: ${totalOffers} | Reseñas: ${totalReviews} | Favoritos: ${totalFavorites} | Reportes: ${totalReports}`,
          link: '/',
        },
      })
    }

    return NextResponse.json({
      ok: true,
      stats: {
        totalUsers, totalListings, activeListings, totalConversations,
        totalMessages, totalOffers, totalReviews, totalFavorites,
        totalNotifications, totalReports,
      },
      backup: 'Neon PITR activo (7 dias)',
    })
  } catch (error) {
    console.error('Backup stats error:', error)
    return NextResponse.json({ error: 'Error' }, { status: 500 })
  }
}
