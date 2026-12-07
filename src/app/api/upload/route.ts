import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { rateLimit, getClientIp } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

const MAX_BYTES = 800 * 1024 // 800 KB despues de re-escalar (data URL cabe en TEXT de Prisma)
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024 // 5 MB antes de procesar

// POST /api/upload - Subir imagen y devolver data URL base64
// (almacenamiento serverless-safe: no escribe a disco, devuelve data URL que se guarda en la BD)
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Debes iniciar sesión' }, { status: 401 })
    }

    // Rate limit: 20 uploads por usuario cada hora
    const userId = (session.user as any).id as string
    const rl = rateLimit(`upload:${userId}`, 20, 3600)
    if (!rl.ok) {
      return NextResponse.json(
        { error: 'Demasiadas subidas. Intenta más tarde.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } }
      )
    }

    const formData = await request.formData()
    const file = formData.get('file') as File | null
    if (!file) {
      return NextResponse.json({ error: 'Archivo requerido' }, { status: 400 })
    }

    // Validar tipo declarado
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg']
    if (!allowed.includes(file.type)) {
      return NextResponse.json({ error: 'Tipo no permitido. Solo JPG, PNG, WEBP.' }, { status: 400 })
    }

    // Validar tamano de entrada
    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json({ error: 'Máximo 5MB' }, { status: 400 })
    }

    // Leer buffer y validar magic bytes (no confiar solo en MIME declarado)
    const buffer = Buffer.from(await file.arrayBuffer())
    if (!isValidImage(buffer)) {
      return NextResponse.json({ error: 'El archivo no es una imagen válida' }, { status: 400 })
    }

    // Re-escalar, recortar al centro (cover crop) y mejorar la imagen con sharp
    let processedBuffer: Buffer = buffer
    let mime = file.type
    try {
      const sharp = (await import('sharp')).default
      const meta = await sharp(buffer).metadata()
      const maxDim = 1280
      const targetRatio = 1 // cuadrado (1:1) — ideal para grilla de anuncios

      if (meta.width && meta.height) {
        // Calcular dimensiones de recorte centrado
        let cropW = meta.width
        let cropH = meta.height
        if (meta.width > meta.height) {
          cropW = meta.height
        } else {
          cropH = meta.width
        }
        const left = Math.floor((meta.width - cropW) / 2)
        const top = Math.floor((meta.height - cropH) / 2)

        processedBuffer = Buffer.from(await sharp(buffer)
          .extract({ left, top, width: cropW, height: cropH })
          .resize(maxDim, maxDim, { fit: 'inside', withoutEnlargement: true })
          .jpeg({ quality: 85, mozjpeg: true })
          .toBuffer())
        mime = 'image/jpeg'
      } else if (buffer.length > MAX_BYTES) {
        processedBuffer = Buffer.from(await sharp(buffer)
          .jpeg({ quality: 75, mozjpeg: true })
          .toBuffer())
        mime = 'image/jpeg'
      }
    } catch {
      processedBuffer = buffer
    }

    // Limitar tamano final del data URL (no debe exceder ~1MB en base64)
    if (processedBuffer.length > MAX_BYTES) {
      return NextResponse.json(
        { error: 'La imagen es demasiado grande incluso después de comprimir. Usa una más pequeña.' },
        { status: 400 }
      )
    }

    // Convertir a data URL base64
    const base64 = processedBuffer.toString('base64')
    const dataUrl = `data:${mime};base64,${base64}`

    return NextResponse.json({
      url: dataUrl,
      ok: true,
      size: processedBuffer.length,
    })
  } catch (error) {
    console.error('Upload error:', error)
    return NextResponse.json({ error: 'Error al subir imagen' }, { status: 500 })
  }
}

// Validar magic bytes de imagenes (no confiar solo en MIME declarado)
function isValidImage(buf: Buffer): boolean {
  if (buf.length < 12) return false
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return true
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
      buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a) return true
  // WEBP: RIFF....WEBP
  if (buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 &&
      buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50) return true
  return false
}
