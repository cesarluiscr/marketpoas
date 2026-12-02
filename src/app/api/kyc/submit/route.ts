import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export const dynamic = 'force-dynamic'

const MAX_DIM = 1024 // KYC: max 1024px (suficiente para ver cedula)
const JPEG_QUALITY = 78

// POST /api/kyc/submit - Enviar verificación de identidad
// Las fotos se re-escalan con sharp y se guardan como data URLs en la BD (privado).
// Solo el admin las puede ver (via /api/admin/kyc/image?userId=...&type=id|selfie).
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) return NextResponse.json({ error: 'Debes iniciar sesión' }, { status: 401 })
    const userId = (session.user as any).id

    const user = await db.user.findUnique({ where: { id: userId } })
    if (!user) return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 })

    if (user.kycStatus === 'verificado') {
      return NextResponse.json({ error: 'Ya estás verificado ✅' }, { status: 400 })
    }
    if (user.kycStatus === 'pendiente') {
      return NextResponse.json({ error: 'Tu verificación está en revisión' }, { status: 400 })
    }

    const formData = await request.formData()
    const idImage = formData.get('idImage') as File | null
    const selfieImage = formData.get('selfieImage') as File | null

    if (!idImage || !selfieImage) {
      return NextResponse.json({ error: 'Foto de cédula y selfie son requeridas' }, { status: 400 })
    }

    // Validar tipo y tamano
    const allowed = ['image/jpeg', 'image/png', 'image/webp']
    for (const file of [idImage, selfieImage]) {
      if (!allowed.includes(file.type)) {
        return NextResponse.json({ error: 'Solo JPG, PNG o WEBP' }, { status: 400 })
      }
      if (file.size > 5 * 1024 * 1024) {
        return NextResponse.json({ error: 'Máximo 5MB por foto' }, { status: 400 })
      }
    }

    // Validar magic bytes y re-escalar con sharp
    const sharp = (await import('sharp')).default
    const processImage = async (file: File): Promise<string> => {
      const buf = Buffer.from(await file.arrayBuffer())
      if (!isValidImage(buf)) throw new Error('invalid')
      const processed = Buffer.from(await sharp(buf)
        .resize(MAX_DIM, MAX_DIM, { fit: 'inside', withoutEnlargement: true })
        .jpeg({ quality: JPEG_QUALITY, mozjpeg: true })
        .toBuffer())
      return `data:image/jpeg;base64,${processed.toString('base64')}`
    }

    let idDataUrl: string, selfieDataUrl: string
    try {
      idDataUrl = await processImage(idImage)
      selfieDataUrl = await processImage(selfieImage)
    } catch {
      return NextResponse.json({ error: 'Una de las fotos no es una imagen válida' }, { status: 400 })
    }

    // Actualizar usuario con data URLs (privados, solo admin los lee)
    await db.user.update({
      where: { id: userId },
      data: {
        kycStatus: 'pendiente',
        kycIdImage: idDataUrl,
        kycSelfieImage: selfieDataUrl,
        kycSubmittedAt: new Date(),
        kycReviewedAt: null,
        kycRejectReason: null,
      },
    })

    return NextResponse.json({
      ok: true,
      status: 'pendiente',
      message: 'Verificación enviada. Te avisaremos cuando se apruebe (usualmente 24-48h).',
    })
  } catch (error) {
    console.error('KYC submit error:', error)
    return NextResponse.json({ error: 'Error al enviar verificación' }, { status: 500 })
  }
}

function isValidImage(buf: Buffer): boolean {
  if (buf.length < 12) return false
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return true
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return true
  if (buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 &&
      buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50) return true
  return false
}
