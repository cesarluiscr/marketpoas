import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export const dynamic = 'force-dynamic'

// POST /api/users/[id]/block - Bloquear usuario
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: blockedId } = await params
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Debes iniciar sesión' }, { status: 401 })
    }
    const blockerId = (session.user as any).id as string

    if (blockedId === blockerId) {
      return NextResponse.json({ error: 'No puedes bloquearte a ti mismo' }, { status: 400 })
    }

    // Verificar que el usuario objetivo existe
    const target = await db.user.findUnique({ where: { id: blockedId }, select: { id: true } })
    if (!target) return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 })

    // Upsert (idempotente)
    await db.userBlock.upsert({
      where: { blockerId_blockedId: { blockerId, blockedId } },
      update: {},
      create: { blockerId, blockedId },
    })

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Block user error:', error)
    return NextResponse.json({ error: 'Error al bloquear' }, { status: 500 })
  }
}

// DELETE /api/users/[id]/block - Desbloquear usuario
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: blockedId } = await params
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Debes iniciar sesión' }, { status: 401 })
    }
    const blockerId = (session.user as any).id as string

    try {
      await db.userBlock.delete({
        where: { blockerId_blockedId: { blockerId, blockedId } },
      })
    } catch {
      // ya no existe: ok
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Unblock user error:', error)
    return NextResponse.json({ error: 'Error al desbloquear' }, { status: 500 })
  }
}

// GET /api/users/[id]/block - Ver si bloqueaste a este usuario
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: blockedId } = await params
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ blocked: false, blockedMe: false })
    }
    const blockerId = (session.user as any).id as string

    // ¿Yo bloqueé a este usuario?
    const iBlocked = await db.userBlock.findUnique({
      where: { blockerId_blockedId: { blockerId, blockedId } },
    })
    // ¿Este usuario me bloqueó a mí?
    const blockedMe = await db.userBlock.findUnique({
      where: { blockerId_blockedId: { blockerId: blockedId, blockedId: blockerId } },
    })

    return NextResponse.json({
      blocked: !!iBlocked,
      blockedMe: !!blockedMe,
    })
  } catch {
    return NextResponse.json({ blocked: false, blockedMe: false })
  }
}
