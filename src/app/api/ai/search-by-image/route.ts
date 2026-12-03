import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export const dynamic = 'force-dynamic'

// POST /api/ai/search-by-image
// Body: { image: dataURL } - Recibe una imagen, la describe con VLM y busca listings similares.
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Debes iniciar sesión' }, { status: 401 })
    }
    const body = await request.json()
    const { image } = body
    if (!image || typeof image !== 'string' || !image.startsWith('data:image/')) {
      return NextResponse.json({ error: 'Imagen requerida (data URL)' }, { status: 400 })
    }
    if (image.length > 500 * 1024) {
      return NextResponse.json({ error: 'Imagen muy grande (máx 500KB)' }, { status: 400 })
    }

    // Cargar el SDK de IA (VLM)
    let description = ''
    let category = ''
    try {
      const ZAI = (await import('z-ai-web-dev-sdk')).default
      const ai = await ZAI.create()
      const result = await ai.chat.completions.create({
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: 'Mira esta imagen de un producto y responde solo en este formato exacto (sin markdown, sin comillas):\nDESCRIPCION: <descripción corta en español del objeto, máximo 10 palabras>\nCATEGORIA: <una de: Alimentos, Vehículos, Muebles, Animales, Herramientas, Hogar, Jardín, Electrodomésticos, Inmuebles, Ropa, Tecnología, Artesanías, Empleos, Servicios, Otros>',
              },
              { type: 'image_url', image_url: { url: image } },
            ],
          },
        ] as any,
        max_tokens: 200,
      })
      description = result.choices?.[0]?.message?.content || ''
      const descMatch = description.match(/DESCRIPCION:\s*(.+)/i)
      const catMatch = description.match(/CATEGORIA:\s*(.+)/i)
      if (descMatch) description = descMatch[1].trim()
      if (catMatch) category = catMatch[1].trim()
    } catch (e) {
      console.error('AI search-by-image error:', e)
      return NextResponse.json({ error: 'No se pudo procesar la imagen con IA' }, { status: 500 })
    }

    // Buscar listings por palabras clave extraidas de la descripcion
    const keywords = description
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length > 3)
      .slice(0, 5)

    const where: any = { status: 'activo' }
    if (category) where.category = category

    let listings: any[] = []
    if (keywords.length > 0) {
      // Buscar en titulo con OR para cada keyword
      listings = await db.listing.findMany({
        where: {
          status: 'activo',
          ...(category ? { category } : {}),
          OR: keywords.map((k) => ({
            title: { contains: k, mode: 'insensitive' },
          })),
        },
        take: 20,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true, title: true, price: true, type: true,
          category: true, location: true, imageUrl: true, createdAt: true,
        },
      })
    }

    return NextResponse.json({
      ok: true,
      aiDescription: description,
      aiCategory: category,
      keywords,
      listings,
    })
  } catch (error) {
    console.error('AI search error:', error)
    return NextResponse.json({ error: 'Error' }, { status: 500 })
  }
}
