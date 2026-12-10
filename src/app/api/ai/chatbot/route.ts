import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export const dynamic = 'force-dynamic'

// POST /api/ai/chatbot
// Body: { question: string }
// Chatbot de ayuda con IA que responde preguntas frecuentes de MarketPoás.
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Debes iniciar sesión' }, { status: 401 })

    const body = await request.json()
    const { question } = body
    if (!question || typeof question !== 'string') {
      return NextResponse.json({ error: 'Pregunta requerida' }, { status: 400 })
    }

    try {
      const ZAI = (await import('z-ai-web-dev-sdk')).default
      const ai = await ZAI.create()
      const result = await ai.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: `Eres el asistente virtual de MarketPoás, el marketplace del cantón de Poás, Costa Rica. Responde en español, breve (máximo 3 frases). Información del sitio:
- Para publicar: toca "Publicar", sube hasta 5 fotos, elige categoría, pon precio y distrito.
- Para comprar: busca en la home o explora el mapa, contacta por chat o WhatsApp.
- Para seguridad: verifica al vendedor con el badge de identidad, lee sus reseñas.
- Pago: por ahora es contacto directo (efectivo, Sinpe, transferencia).
- Distritos: San Pedro, San Juan, San Rafael, Sabana Redonda.
- Si tienes un problema, contacta al admin en admin@marketpoas.cr.`,
          },
          { role: 'user', content: question },
        ] as any,
        max_tokens: 200,
      })
      const answer = result.choices?.[0]?.message?.content?.trim() || ''
      return NextResponse.json({ answer })
    } catch {
      // Fallback con respuestas predefinidas
      const q = question.toLowerCase()
      let answer = 'No pude procesar tu pregunta en este momento. Contacta a admin@marketpoas.cr para ayuda.'
      if (q.includes('publicar') || q.includes('vender')) answer = 'Para publicar: toca "Publicar", sube hasta 5 fotos, elige categoría, pon precio y distrito. ¡Es gratis!'
      else if (q.includes('comprar') || q.includes('buscar')) answer = 'Para comprar: busca en la home o explora el mapa. Toca un anuncio y contacta al vendedor por chat o WhatsApp.'
      else if (q.includes('seguro') || q.includes('estafa')) answer = 'Para seguridad: verifica al vendedor con el badge de identidad, lee sus reseñas y reúnete en lugares públicos.'
      else if (q.includes('pago') || q.includes('pagar')) answer = 'Por ahora el pago es directo entre comprador y vendedor (efectivo, Sinpe, transferencia). Nosotros no procesamos pagos todavía.'
      return NextResponse.json({ answer })
    }
  } catch {
    return NextResponse.json({ error: 'Error' }, { status: 500 })
  }
}
