import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { notify } from '@/lib/notify'
import { formatCRCFull } from '@/lib/market'

export const dynamic = 'force-dynamic'

// GET /api/listings/[id] - Detalle con datos del vendedor
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const listing = await db.listing.findUnique({
      where: { id },
      include: {
        user: {
          select: { id: true, name: true, image: true, phone: true },
        },
      },
    })

    if (!listing) {
      return NextResponse.json({ error: 'Anuncio no encontrado' }, { status: 404 })
    }

    return NextResponse.json({ listing })
  } catch (error) {
    console.error('Error fetching listing:', error)
    return NextResponse.json({ error: 'Error al obtener anuncio' }, { status: 500 })
  }
}

// DELETE /api/listings/[id] - Solo el dueño puede borrar
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Debes iniciar sesión' }, { status: 401 })
    }

    const listing = await db.listing.findUnique({ where: { id } })
    if (!listing) {
      return NextResponse.json({ error: 'Anuncio no encontrado' }, { status: 404 })
    }
    if (!listing.userId || listing.userId !== (session.user as any).id) {
      return NextResponse.json({ error: 'No tienes permiso' }, { status: 403 })
    }

    await db.listing.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting listing:', error)
    return NextResponse.json({ error: 'Error al eliminar' }, { status: 500 })
  }
}

// PATCH /api/listings/[id] - Cambiar estado (activo / vendido / pausado) O editar campos
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Debes iniciar sesión' }, { status: 401 })
    }
    const listing = await db.listing.findUnique({ where: { id } })
    if (!listing) {
      return NextResponse.json({ error: 'Anuncio no encontrado' }, { status: 404 })
    }
    if (!listing.userId || listing.userId !== (session.user as any).id) {
      return NextResponse.json({ error: 'No tienes permiso' }, { status: 403 })
    }

    const body = await request.json()

    // Caso 1: solo cambiar estado (legacy)
    if (typeof body.status === 'string' && Object.keys(body).length === 1) {
      if (!['activo', 'vendido', 'pausado'].includes(body.status)) {
        return NextResponse.json({ error: 'Estado inválido' }, { status: 400 })
      }
      const updated = await db.listing.update({ where: { id }, data: { status: body.status } })
      return NextResponse.json({ listing: updated })
    }

    // Caso 2: editar campos (titulo, descripcion, precio, etc.)
    const {
      title, description, price, category, condition, location,
      imageUrl, images, contactName, contactPhone, contactWhatsapp,
      negotiable, exchangeFor,
      metaKm, metaYear, metaBrand, metaModel,
      metaAreaM2, metaBedrooms, metaBathrooms,
      metaSize, metaWeight, metaCapacity, metaExperience,
    } = body

    const data: any = {}
    if (typeof title === 'string' && title.trim().length >= 3) data.title = title.trim()
    if (typeof description === 'string' && description.trim().length >= 10) data.description = description.trim()
    if (price !== undefined && !Number.isNaN(Number(price))) data.price = Number(price)
    if (typeof category === 'string' && category.trim()) data.category = category.trim()
    if (typeof condition === 'string' && ['nuevo', 'usado'].includes(condition)) data.condition = condition
    if (typeof location === 'string' && location.trim()) data.location = location.trim()
    if (typeof contactName === 'string' && contactName.trim()) data.contactName = contactName.trim()
    if (typeof contactPhone === 'string' && contactPhone.trim()) data.contactPhone = contactPhone.trim()
    if (typeof contactWhatsapp === 'string') data.contactWhatsapp = contactWhatsapp.trim() || null
    if (typeof negotiable === 'boolean') data.negotiable = negotiable
    if (typeof exchangeFor === 'string') data.exchangeFor = exchangeFor.trim() || null

    // Galeria de imagenes (max 5)
    if (Array.isArray(images)) {
      const gallery = images
        .filter((img: any) => typeof img === 'string' && (img.startsWith('data:image/') || img.startsWith('http')))
        .slice(0, 5)
      data.images = gallery
      if (gallery.length > 0) data.imageUrl = gallery[0]
    } else if (typeof imageUrl === 'string') {
      data.imageUrl = imageUrl || null
    }

    // Campos meta numericos
    if (metaKm !== undefined) { const n = Number(metaKm); if (!Number.isNaN(n) && n >= 0) data.metaKm = Math.floor(n) }
    if (metaYear !== undefined) { const n = Number(metaYear); if (!Number.isNaN(n) && n >= 1900 && n <= new Date().getFullYear() + 1) data.metaYear = Math.floor(n) }
    if (typeof metaBrand === 'string') data.metaBrand = metaBrand.trim() || null
    if (typeof metaModel === 'string') data.metaModel = metaModel.trim() || null
    if (metaAreaM2 !== undefined) { const n = Number(metaAreaM2); if (!Number.isNaN(n) && n >= 0) data.metaAreaM2 = Math.floor(n) }
    if (metaBedrooms !== undefined) { const n = Number(metaBedrooms); if (!Number.isNaN(n) && n >= 0) data.metaBedrooms = Math.floor(n) }
    if (metaBathrooms !== undefined) { const n = Number(metaBathrooms); if (!Number.isNaN(n) && n >= 0) data.metaBathrooms = Math.floor(n) }
    if (metaSize !== undefined) { const n = Number(metaSize); if (!Number.isNaN(n) && n >= 0) data.metaSize = Math.floor(n) }
    if (metaWeight !== undefined) { const n = Number(metaWeight); if (!Number.isNaN(n) && n >= 0) data.metaWeight = Math.floor(n) }
    if (metaCapacity !== undefined) { const n = Number(metaCapacity); if (!Number.isNaN(n) && n >= 0) data.metaCapacity = Math.floor(n) }
    if (metaExperience !== undefined) { const n = Number(metaExperience); if (!Number.isNaN(n) && n >= 0) data.metaExperience = Math.floor(n) }

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: 'No se enviaron campos para actualizar' }, { status: 400 })
    }

    const updated = await db.listing.update({ where: { id }, data })

    // Si el precio bajo, notificar a quienes lo tienen en favoritos
    if (data.price !== undefined && data.price < listing.price) {
      try {
        const favorites = await db.favorite.findMany({
          where: { listingId: id },
          select: { userId: true },
        })
        for (const fav of favorites) {
          await notify(fav.userId, {
            type: 'system',
            title: '¡Precio bajó! 🔥',
            body: `"${listing.title}" bajó de ${formatCRCFull(listing.price)} a ${formatCRCFull(data.price)}`,
            link: `/?listing=${id}`,
          })
        }
      } catch {}
    }

    return NextResponse.json({ listing: updated })
  } catch (error) {
    console.error('Error updating listing:', error)
    return NextResponse.json({ error: 'Error al actualizar' }, { status: 500 })
  }
}
