import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import crypto from 'crypto'

export const dynamic = 'force-dynamic'

const CHAT_SECRET = process.env.CHAT_SECRET || 'marketpoas-chat-secret-2026'

// GET /api/chat/token?conversationId=...
// Devuelve una firma HMAC que el cliente envia al chat-service para
// demostrar que la app Next.js lo autoriza a unirse a esa conversacion.
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) {
    return NextResponse.json({ error: 'Debes iniciar sesión' }, { status: 401 })
  }
  const userId = (session.user as any).id as string
  const { searchParams } = new URL(request.url)
  const conversationId = searchParams.get('conversationId')
  if (!conversationId) {
    return NextResponse.json({ error: 'conversationId requerido' }, { status: 400 })
  }

  // Verificar que el usuario pertenece a esa conversacion
  const conv = await db.conversation.findUnique({ where: { id: conversationId } })
  if (!conv || (conv.fromUserId !== userId && conv.toUserId !== userId)) {
    return NextResponse.json({ error: 'No tienes permiso' }, { status: 403 })
  }

  // Generar firma HMAC del conversationId
  const signature = crypto
    .createHmac('sha256', CHAT_SECRET)
    .update(conversationId)
    .digest('hex')

  return NextResponse.json({ signature, conversationId })
}
