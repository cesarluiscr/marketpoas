import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import fs from 'fs/promises'
import path from 'path'

export const dynamic = 'force-dynamic'

// GET /api/admin/kyc/file?name=...  -  Sirve una foto KYC SOLO a admins
// Los archivos viven en /data/kyc (fuera de /public), no son accesibles por URL publica.
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) {
    return NextResponse.json({ error: 'Sin permisos' }, { status: 401 })
  }
  const user = await db.user.findUnique({
    where: { id: (session.user as any).id },
    select: { role: true },
  })
  if (user?.role !== 'admin') {
    return NextResponse.json({ error: 'Sin permisos' }, { status: 403 })
  }

  const { searchParams } = new URL(request.url)
  const name = searchParams.get('name')
  if (!name || !/^[a-zA-Z0-9._-]+\.(jpg|jpeg|png|webp)$/i.test(name)) {
    return NextResponse.json({ error: 'Archivo inválido' }, { status: 400 })
  }

  const filePath = path.join(process.cwd(), 'data', 'kyc', name)
  // Prevenir path traversal
  const resolved = path.resolve(filePath)
  const dataDir = path.resolve(path.join(process.cwd(), 'data', 'kyc'))
  if (!resolved.startsWith(dataDir)) {
    return NextResponse.json({ error: 'Ruta inválida' }, { status: 400 })
  }

  try {
    const buf = await fs.readFile(resolved)
    const ext = path.extname(name).toLowerCase()
    const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg'
    return new NextResponse(buf, {
      status: 200,
      headers: {
        'Content-Type': mime,
        'Cache-Control': 'private, no-store, max-age=0',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  } catch {
    return NextResponse.json({ error: 'Archivo no encontrado' }, { status: 404 })
  }
}
