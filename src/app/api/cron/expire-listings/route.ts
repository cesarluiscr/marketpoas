import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

// GET /api/cron/expire-listings
// Marca como 'pausado' los anuncios cuya fecha expiresAt ya paso.
// Protegido con CRON_SECRET para evitar llamadas externas.
// Se llama automaticamente por Vercel Cron cada dia (ver vercel.json).
export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  const expected = `Bearer ${process.env.CRON_SECRET || 'marketpoas-cron-2026'}`
  if (authHeader !== expected) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  }
  try {
    const result = await db.listing.updateMany({
      where: {
        status: 'activo',
        expiresAt: { lt: new Date() },
      },
      data: { status: 'pausado' },
    })
    return NextResponse.json({
      ok: true,
      expired: result.count,
      message: `${result.count} anuncios marcados como pausados por vencimiento.`,
    })
  } catch (error) {
    console.error('Expire-listings cron error:', error)
    return NextResponse.json({ error: 'Error' }, { status: 500 })
  }
}
