import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export const dynamic = 'force-dynamic'

// POST /api/reviews/[id]/reply - Vendedor responde a su resena
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Debes iniciar sesión' }, { status: 401 })
    }
    const userId = (session.user as any).id as string

    const body = await request.json()
    const { reply } = body
    if (!reply || typeof reply !== 'string' || reply.trim().length === 0) {
      return NextResponse.json({ error: 'Respuesta requerida' }, { status: 400 })
    }
    if (reply.length > 500) {
      return NextResponse.json({ error: 'Máximo 500 caracteres' }, { status: 400 })
    }

    // Verificar que la resena existe y que el usuario es el destinatario (el vendedor)
    const review = await db.review.findUnique({ where: { id } })
    if (!review) return NextResponse.json({ error: 'Reseña no encontrada' }, { status: 404 })
    if (review.toUserId !== userId) {
      return NextResponse.json({ error: 'Solo el vendedor puede responder a su reseña' }, { status: 403 })
    }
    if (review.reply) {
      return NextResponse.json({ error: 'Ya respondiste esta reseña' }, { status: 400 })
    }

    const updated = await db.review.update({
      where: { id },
      data: { reply: reply.trim(), replyAt: new Date() },
    })

    return NextResponse.json({ review: updated })
  } catch (error) {
    console.error('Reply review error:', error)
    return NextResponse.json({ error: 'Error' }, { status: 500 })
  }
}
