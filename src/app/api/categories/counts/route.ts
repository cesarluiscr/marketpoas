import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

// GET /api/categories/counts - Cantidad de anuncios activos por categoria
export async function GET() {
  try {
    const result = await db.listing.groupBy({
      by: ['category'],
      where: { status: 'activo' },
      _count: true,
    })
    const counts: Record<string, number> = {}
    for (const r of result as any[]) {
      counts[r.category] = r._count
    }
    return NextResponse.json({ counts })
  } catch {
    return NextResponse.json({ counts: {} })
  }
}
