import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export const dynamic = 'force-dynamic'

// POST /api/ai/smart-trade - Sugerir trueques inteligentes entre anuncios
// Body: { listingId } - busca anuncios de otros usuarios que podrian intercambiarse
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Debes iniciar sesión' }, { status: 401 })
    const body = await request.json()
    const { listingId } = body
    if (!listingId) return NextResponse.json({ error: 'listingId requerido' }, { status: 400 })

    const myListing = await db.listing.findUnique({ where: { id: listingId } })
    if (!myListing || !myListing.exchangeFor) {
      return NextResponse.json({ suggestions: [], message: 'Este anuncio no acepta trueque' })
    }

    // Buscar anuncios activos de otros usuarios cuya categoria coinca con lo que busco
    const searchTerms = myListing.exchangeFor.toLowerCase().split(/\s+/).filter((w: string) => w.length > 3)
    const where: any = {
      status: 'activo',
      type: 'venta',
      userId: { not: (session.user as any).id },
    }
    if (searchTerms.length > 0) {
      where.OR = searchTerms.map((t: string) => ({
        OR: [
          { title: { contains: t, mode: 'insensitive' as const } },
          { description: { contains: t, mode: 'insensitive' as const } },
        ],
      }))
    }

    const suggestions = await db.listing.findMany({
      where,
      select: { id: true, title: true, price: true, imageUrl: true, location: true, category: true },
      take: 5,
    })

    return NextResponse.json({
      suggestions,
      exchangeFor: myListing.exchangeFor,
      message: suggestions.length > 0
        ? `Encontramos ${suggestions.length} anuncio(s) que podrían interesarte para intercambiar por "${myListing.exchangeFor}"`
        : 'No encontramos anuncios para intercambiar en este momento.',
    })
  } catch { return NextResponse.json({ suggestions: [], message: 'Error' }) }
}
