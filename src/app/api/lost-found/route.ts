import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export const dynamic = 'force-dynamic'

// GET /api/lost-found - Listar objetos y mascotas perdidas
export async function GET() {
  try {
    const items = await db.listing.findMany({
      where: { category: { in: ['Animales'] }, type: 'compra', status: 'activo' },
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: { id: true, title: true, description: true, location: true, imageUrl: true, createdAt: true, images: true },
    })
    return NextResponse.json({ items })
  } catch { return NextResponse.json({ items: [] }) }
}

// POST /api/lost-found - Publicar objeto/mascota perdida o encontrada
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Debes iniciar sesión' }, { status: 401 })
    const body = await request.json()
    const { title, description, location, type, imageUrl, images } = body
    if (!title || !description) return NextResponse.json({ error: 'Título y descripción requeridos' }, { status: 400 })
    const listing = await db.listing.create({
      data: {
        type: type || 'compra',
        title: title.trim(),
        description: description.trim(),
        price: 0,
        category: 'Animales',
        condition: 'usado',
        location: location || 'San Pedro',
        contactName: (session.user as any).name || 'Vecino',
        contactPhone: '',
        userId: (session.user as any).id,
        imageUrl: imageUrl || null,
        images: images || [],
        status: 'activo',
        expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      },
    })
    return NextResponse.json({ ok: true, listing }, { status: 201 })
  } catch { return NextResponse.json({ error: 'Error' }, { status: 500 }) }
}
