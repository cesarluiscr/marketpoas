import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { CATEGORIES } from '@/lib/market'

export const dynamic = 'force-dynamic'

// POST /api/ai/detect-category
// Body: { image: dataURL }
// Detecta la categoria del producto en la imagen usando IA.
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Debes iniciar sesión' }, { status: 401 })

    const body = await request.json()
    const { image } = body
    if (!image || typeof image !== 'string' || !image.startsWith('data:image/')) {
      return NextResponse.json({ error: 'Imagen requerida' }, { status: 400 })
    }

    try {
      const ZAI = (await import('z-ai-web-dev-sdk')).default
      const ai = await ZAI.create()
      const result = await ai.chat.completions.create({
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: `Mira esta imagen y responde solo con el nombre de una de estas categorias exactas: ${CATEGORIES.join(', ')}. Responde solo la categoria, nada mas.` },
              { type: 'image_url', image_url: { url: image } },
            ],
          },
        ] as any,
        max_tokens: 30,
      })
      let category = result.choices?.[0]?.message?.content?.trim() || ''
      // Limpiar: quitar puntos, espacios extra, etc
      category = category.replace(/[.\n\r]/g, '').trim()
      // Verificar que sea una categoria valida
      if (!CATEGORIES.includes(category)) {
        // Buscar la mas parecida
        const found = CATEGORIES.find((c) => c.toLowerCase().includes(category.toLowerCase()) || category.toLowerCase().includes(c.toLowerCase()))
        category = found || 'Otros'
      }
      return NextResponse.json({ category })
    } catch {
      return NextResponse.json({ category: null, error: 'No se pudo detectar la categoría' })
    }
  } catch {
    return NextResponse.json({ error: 'Error' }, { status: 500 })
  }
}
