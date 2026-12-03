import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export const dynamic = 'force-dynamic'

// POST /api/ai/detect-spam
// Body: { title, description, price }
// Analiza el texto del anuncio con el LLM y devuelve un score de spam/fraude.
// Requiere sesion de admin.
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Debes iniciar sesión' }, { status: 401 })
    }
    const user = await db.user.findUnique({
      where: { id: (session.user as any).id },
      select: { role: true },
    })
    if (user?.role !== 'admin') {
      return NextResponse.json({ error: 'Solo admin' }, { status: 403 })
    }

    const body = await request.json()
    const { title, description, price } = body
    if (!title) {
      return NextResponse.json({ error: 'title requerido' }, { status: 400 })
    }

    let analysis = { score: 0, reasons: [] as string[] }
    try {
      const ZAI = (await import('z-ai-web-dev-sdk')).default
      const ai = await ZAI.create()
      const result = await ai.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'Eres un moderador de un marketplace. Analizas anuncios para detectar spam/fraude. Responde en JSON exacto: {"score": <0-100>, "reasons": ["motivo1", "motivo2"]}. Indicadores de spam: precios irreales, lenguaje urgente, datos de contacto en el cuerpo, enlaces externos, ofertas de dinero fácil, productos falsificados.',
          },
          {
            role: 'user',
            content: `Analiza este anuncio:\nTítulo: ${title}\nDescripción: ${description || '(sin descripción)'}\nPrecio: ₡${price || 'no especificado'}`,
          },
        ],
        max_tokens: 200,
      })
      const text = result.choices?.[0]?.message?.content || ''
      try {
        analysis = JSON.parse(text)
      } catch {
        // fallback si no devuelve JSON valido
        analysis = { score: 0, reasons: ['No se pudo analizar'] }
      }
    } catch (e) {
      console.error('AI detect-spam error:', e)
      // Heuristicas basicas si la IA no esta disponible
      const reasons: string[] = []
      let score = 0
      if (/\bgratis\b|\bregalo\b/i.test(title)) { score += 20; reasons.push('Palabra "gratis/regalo" en título') }
      if (price && price < 1000 && /casa|carro|moto|iphone|samsung|laptop/i.test(title)) {
        score += 40; reasons.push('Precio muy bajo para el tipo de producto')
      }
      if (/whatsapp|wa\.me|tel:|\+\d{8,}/i.test(description || '')) {
        score += 15; reasons.push('Contacto en descripción')
      }
      if (/http|www\.|\.com/i.test(description || '')) {
        score += 20; reasons.push('Enlaces externos en descripción')
      }
      analysis = { score, reasons }
    }

    return NextResponse.json({
      ok: true,
      ...analysis,
    })
  } catch (error) {
    console.error('Detect spam error:', error)
    return NextResponse.json({ error: 'Error' }, { status: 500 })
  }
}
