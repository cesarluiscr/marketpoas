import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

// GET /api/business-ads - Banner publicitario de comercios locales verificados
export async function GET() {
  try {
    const businesses = await db.business.findMany({
      where: { verified: true },
      select: { id: true, name: true, description: true, category: true, phone: true, whatsapp: true, location: true },
      take: 10,
    })
    if (businesses.length === 0) return NextResponse.json({ ads: [] })
    // Rotar: elegir uno al azar
    const random = businesses[Math.floor(Math.random() * businesses.length)]
    return NextResponse.json({ ads: [random] })
  } catch { return NextResponse.json({ ads: [] }) }
}
