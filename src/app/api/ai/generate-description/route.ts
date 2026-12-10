import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export const dynamic = 'force-dynamic'

// POST /api/ai/generate-description
// Body: { keywords: string, category: string }
// Genera una descripcion atractiva del anuncio con IA.
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Debes iniciar sesión' }, { status: 401 })

    const body = await request.json()
    const { keywords, category } = body
    if (!keywords || typeof keywords !== 'string') {
      return NextResponse.json({ error: 'Palabras clave requeridas' }, { status: 400 })
    }

    try {
      const ZAI = (await import('z-ai-web-dev-sdk')).default
      const ai = await ZAI.create()
      const result = await ai.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'Eres un asistente que escribe descripciones de anuncios para un marketplace local en Costa Rica. Escribe en español, máximo 2 párrafos, persuasivo pero honesto. No uses emojis. No uses markdown.',
          },
          {
            role: 'user',
            content: `Escribe una descripción para un anuncio de "${category || 'producto'}" con estas características: ${keywords}`,
          },
        ] as any,
        max_tokens: 300,
      })
      const description = result.choices?.[0]?.message?.content?.trim() || ''
      return NextResponse.json({ description })
    } catch {
      // Fallback: usar las palabras clave directamente
      return NextResponse.json({
        description: `${keywords}. Producto en buen estado, disponible para retiro en persona en el cantón de Poás. Contacta por chat o WhatsApp para más información.`,
      })
    }
  } catch {
    return NextResponse.json({ error: 'Error' }, { status: 500 })
  }
}
