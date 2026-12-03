import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

// POST /api/ai/suggest-price
// Body: { title, category, condition } - sugiere un precio basado en anuncios historicos similares.
// No requiere sesion (es solo una sugerencia informativa).
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { title, category, condition } = body
    if (!title || typeof title !== 'string') {
      return NextResponse.json({ error: 'title requerido' }, { status: 400 })
    }

    // Buscar anuncios similares (misma categoria, mismo condition si viene)
    const where: any = { status: 'activo' }
    if (category) where.category = category
    if (condition) where.condition = condition

    const similar = await db.listing.findMany({
      where,
      select: { price: true },
      take: 50,
      orderBy: { createdAt: 'desc' },
    })

    if (similar.length === 0) {
      return NextResponse.json({
        suggestedPrice: null,
        range: null,
        sampleSize: 0,
        message: 'No hay anuncios similares en esta categoria para sugerir un precio.',
      })
    }

    const prices = similar.map((l) => l.price).sort((a, b) => a - b)
    const min = prices[0]
    const max = prices[prices.length - 1]
    const median = prices[Math.floor(prices.length / 2)]
    const avg = Math.round(prices.reduce((s, p) => s + p, 0) / prices.length)

    // Sugerencia: media entre mediana y promedio (suavizada)
    const suggestedPrice = Math.round((median + avg) / 2)

    return NextResponse.json({
      suggestedPrice,
      range: { min, max, median, avg },
      sampleSize: similar.length,
    })
  } catch (error) {
    console.error('AI suggest-price error:', error)
    return NextResponse.json({ error: 'Error' }, { status: 500 })
  }
}
