import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export const dynamic = 'force-dynamic'

// GET /api/admin/kyc/file?userId=...&type=id|selfie
// Devuelve la foto KYC de un usuario SOLO a admins.
// Las fotos se guardan como data URLs en la BD (campo kycIdImage / kycSelfieImage).
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) {
    return NextResponse.json({ error: 'Sin permisos' }, { status: 401 })
  }
  const admin = await db.user.findUnique({
    where: { id: (session.user as any).id },
    select: { role: true },
  })
  if (admin?.role !== 'admin') {
    return NextResponse.json({ error: 'Sin permisos' }, { status: 403 })
  }

  const { searchParams } = new URL(request.url)
  const userId = searchParams.get('userId')
  const type = searchParams.get('type') // 'id' | 'selfie'
  if (!userId || !['id', 'selfie'].includes(type || '')) {
    return NextResponse.json({ error: 'Parámetros inválidos' }, { status: 400 })
  }

  const user = await db.user.findUnique({
    where: { id: userId },
    select: { kycIdImage: true, kycSelfieImage: true },
  })
  if (!user) return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 })

  const dataUrl = type === 'id' ? user.kycIdImage : user.kycSelfieImage
  if (!dataUrl || !dataUrl.startsWith('data:image/')) {
    return NextResponse.json({ error: 'Sin foto' }, { status: 404 })
  }

  // El data URL ya tiene la forma data:image/jpeg;base64,XXXX
  // Redirigimos (302) al data URL no es posible; en su lugar, devolvemos el binario.
  const match = dataUrl.match(/^data:(image\/[a-z]+);base64,(.+)$/)
  if (!match) return NextResponse.json({ error: 'Formato inválido' }, { status: 500 })

  const mime = match[1]
  const buf = Buffer.from(match[2], 'base64')
  return new NextResponse(buf, {
    status: 200,
    headers: {
      'Content-Type': mime,
      'Cache-Control': 'private, no-store, max-age=0',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
