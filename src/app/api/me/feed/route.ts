import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export const dynamic = 'force-dynamic'

// GET /api/me/feed - Anuncios recomendados basados en el historial del usuario.
// Si no hay historial, devuelve los mas vistos (populares).
export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    const userId = (session?.user as any)?.id

    // Si hay sesion, buscar las categorias y distritos mas frecuentes en sus favoritos y vistas
    let preferredCategories: string[] = []
    let preferredLocations: string[] = []

    if (userId) {
      // Categorias mas favoritas
      const favCats = await db.favorite.findMany({
        where: { userId },
        select: { listing: { select: { category: true } } },
        take: 20,
      })
      const catCount: Record<string, number> = {}
      for (const f of favCats) {
        catCount[f.listing.category] = (catCount[f.listing.category] || 0) + 1
      }
      preferredCategories = Object.entries(catCount)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([c]) => c)

      // Distritos mas frecuentes
      const favLocs = await db.favorite.findMany({
        where: { userId },
        select: { listing: { select: { location: true } } },
        take: 20,
      })
      const locCount: Record<string, number> = {}
      for (const f of favLocs) {
        locCount[f.listing.location] = (locCount[f.listing.location] || 0) + 1
      }
      preferredLocations = Object.entries(locCount)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([l]) => l)
    }

    // Buscar anuncios que coincidan con las preferencias
    let where: any = { status: 'activo' }
    if (preferredCategories.length > 0 || preferredLocations.length > 0) {
      where.OR = []
      if (preferredCategories.length > 0) {
        where.OR.push({ category: { in: preferredCategories } })
      }
      if (preferredLocations.length > 0) {
        where.OR.push({ location: { in: preferredLocations } })
      }
    }

    const feed = await db.listing.findMany({
      where,
      select: {
        id: true, title: true, price: true, type: true,
        category: true, location: true, imageUrl: true, views: true,
        createdAt: true,
      },
      orderBy: [
        { promoted: 'desc' },
        { views: 'desc' },
        { createdAt: 'desc' },
      ],
      take: 10,
    })

    return NextResponse.json({
      feed,
      personalized: preferredCategories.length > 0 || preferredLocations.length > 0,
      preferredCategories,
      preferredLocations,
    })
  } catch (error) {
    console.error('Feed error:', error)
    return NextResponse.json({ feed: [], personalized: false })
  }
}
