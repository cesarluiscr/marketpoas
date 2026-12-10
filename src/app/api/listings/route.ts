import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export const dynamic = 'force-dynamic'

// Coordenadas aproximadas de los distritos del cantón de Poás
const DISTRICT_COORDS: Record<string, { lat: number; lng: number }> = {
  'San Pedro': { lat: 10.0746, lng: -84.2336 },
  'San Juan': { lat: 10.0587, lng: -84.2167 },
  'San Rafael': { lat: 10.0420, lng: -84.2080 },
  'Carrillos': { lat: 10.0920, lng: -84.2510 },
  'Sabana Redonda': { lat: 10.1080, lng: -84.2230 },
}

// GET /api/listings - Listar anuncios con filtros opcionales
// Soporta paginacion con ?limit=20&offset=0 (default: 0..50)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type')
    const category = searchParams.get('category')
    const location = searchParams.get('location')
    const search = searchParams.get('search')
    const minPrice = searchParams.get('minPrice')
    const maxPrice = searchParams.get('maxPrice')
    const condition = searchParams.get('condition')
    const sort = searchParams.get('sort') ?? 'recent'

    const limit = Math.min(Math.max(parseInt(searchParams.get('limit') ?? '20', 10) || 20, 1), 50)
    const offset = Math.max(parseInt(searchParams.get('offset') ?? '0', 10) || 0, 0)

    const where: any = { status: 'activo' }

    if (type && (type === 'venta' || type === 'compra')) {
      where.type = type
    }
    if (category && category !== 'todas') {
      where.category = category
    }
    if (location && location !== 'todas') {
      where.location = location
    }
    if (minPrice) {
      const p = parseFloat(minPrice)
      if (!Number.isNaN(p)) where.price = { ...where.price, gte: p }
    }
    if (maxPrice) {
      const p = parseFloat(maxPrice)
      if (!Number.isNaN(p)) where.price = { ...where.price, lte: p }
    }
    if (condition && condition !== 'todas' && ['nuevo', 'usado'].includes(condition)) {
      where.condition = condition
    }
    if (searchParams.get('delivery') === 'true') {
      where.delivery = true
    }
    if (searchParams.get('pickup') === 'true') {
      where.delivery = false
    }

    // Búsqueda insensible a acentos y mayúsculas
    if (search) {
      const normalize = (s: string) =>
        s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      const allActive = await db.listing.findMany({
        where: { status: 'activo', ...where },
      })
      const normSearch = normalize(search)
      const filtered = allActive.filter((l) => {
        const t = normalize(`${l.title} ${l.description}`)
        return t.includes(normSearch)
      })
      filtered.sort((a, b) => {
        if (sort === 'price_asc') return a.price - b.price
        if (sort === 'price_desc') return b.price - a.price
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      })
      const paged = filtered.slice(offset, offset + limit + 1)
      const hasMore = paged.length > limit
      return NextResponse.json({ listings: paged.slice(0, limit), hasMore, total: filtered.length })
    }

    let orderBy: any = { createdAt: 'desc' }
    if (sort === 'price_asc') orderBy = { price: 'asc' }
    if (sort === 'price_desc') orderBy = { price: 'desc' }

    // Si se ordena por distancia (Haversine), se hace en JS tras obtener listings activos
    if (sort === 'distance') {
      const lat = parseFloat(searchParams.get('lat') || '')
      const lng = parseFloat(searchParams.get('lng') || '')
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        const allListings = await db.listing.findMany({
          where,
          include: { user: { select: { name: true, image: true } } },
        })
        const withDist = allListings.map((l) => {
          // Si listing no tiene lat/lng, asignar distancia grande (al final)
          if (l.lat == null || l.lng == null) return { ...l, _dist: 999999 }
          const dl = l.lat - lat
          const dn = l.lng - lng
          // Aproximacion Haversine (en km, sin raiz final porque solo se ordena)
          const a = Math.sin(dl * Math.PI / 180 / 2) ** 2 +
            Math.cos(lat * Math.PI / 180) * Math.cos(l.lat * Math.PI / 180) *
            Math.sin(dn * Math.PI / 180 / 2) ** 2
          const distKm = 2 * 6371 * Math.asin(Math.sqrt(a))
          return { ...l, _dist: distKm }
        })
        withDist.sort((a, b) => (a._dist as number) - (b._dist as number))
        const paged = withDist.slice(offset, offset + limit + 1)
        const hasMore = paged.length > limit
        const cleanListings = paged.slice(0, limit).map(({ _dist, ...l }) => l)
        return NextResponse.json({
          listings: cleanListings,
          hasMore,
        })
      }
      // sin coords validas: fallback a recientes
    }

    // Si se ordena por recientes, los promovidos van primero
    if (sort === 'recent') {
      const allListings = await db.listing.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { name: true, image: true } } },
      })
      // Limpiar promociones expiradas y poner promovidos primero
      const now = new Date()
      const promoted = allListings.filter(
        (l) => l.promoted && l.promotedUntil && new Date(l.promotedUntil) > now
      )
      const regular = allListings.filter(
        (l) => !l.promoted || !l.promotedUntil || new Date(l.promotedUntil) <= now
      )
      const combined = [...promoted, ...regular]
      const paged = combined.slice(offset, offset + limit + 1)
      const hasMore = paged.length > limit
      return NextResponse.json({ listings: paged.slice(0, limit), hasMore, total: combined.length })
    }

    const listings = await db.listing.findMany({
      where,
      orderBy,
      take: limit + 1,
      skip: offset,
      include: { user: { select: { name: true, image: true } } },
    })
    const hasMore = listings.length > limit
    return NextResponse.json({ listings: listings.slice(0, limit), hasMore })
  } catch (error) {
    console.error('Error fetching listings:', error)
    return NextResponse.json(
      { error: 'Error al obtener anuncios' },
      { status: 500 }
    )
  }
}

// POST /api/listings - Crear nuevo anuncio
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Debes iniciar sesión para publicar' }, { status: 401 })
    }
    const body = await request.json()

    // Limite de 50 anuncios activos por usuario (100 si esta verificado)
    const activeCount = await db.listing.count({
      where: { userId: session.user.id, status: 'activo' },
    })
    const user = await db.user.findUnique({
      where: { id: session.user.id },
      select: { kycStatus: true },
    })
    const limit = user?.kycStatus === 'verificado' ? 100 : 50
    if (activeCount >= limit) {
      return NextResponse.json({
        error: `Has alcanzado el límite de ${limit} anuncios activos. Elimina o pausa algunos para publicar nuevos.`,
      }, { status: 400 })
    }

    const {
      type,
      title,
      description,
      price,
      currency,
      category,
      condition,
      location,
      imageUrl,
      images, // array de hasta 5 data URLs
      contactName,
      contactPhone,
      contactWhatsapp,
      // Campos meta por categoría
      metaKm, metaYear, metaBrand, metaModel,
      metaAreaM2, metaBedrooms, metaBathrooms,
      metaSize, metaWeight, metaCapacity, metaExperience,
      // Negociación e intercambio
      negotiable, exchangeFor, delivery,
    } = body

    // Validar galeria de imagenes (max 5, deben ser data URLs)
    let gallery: string[] = []
    if (Array.isArray(images)) {
      gallery = images
        .filter((img: any) => typeof img === 'string' && img.startsWith('data:image/'))
        .slice(0, 5)
    }
    // imageUrl (legacy, primera foto) se agrega al inicio si esta y no esta en images
    if (imageUrl && typeof imageUrl === 'string' && imageUrl.startsWith('data:image/') && !gallery.includes(imageUrl)) {
      gallery = [imageUrl, ...gallery].slice(0, 5)
    }

    if (!type || !['venta', 'compra'].includes(type)) {
      return NextResponse.json({ error: 'Tipo inválido' }, { status: 400 })
    }
    if (!title || title.trim().length < 3) {
      return NextResponse.json({ error: 'Título muy corto' }, { status: 400 })
    }
    // Deteccion de duplicados: mismo titulo + categoria en los ultimos 30 dias
    const existingDup = await db.listing.findFirst({
      where: {
        userId: session.user.id,
        title: { contains: title.trim(), mode: 'insensitive' },
        category,
        status: 'activo',
        createdAt: { gt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
      },
      select: { id: true, title: true },
    })
    if (existingDup) {
      return NextResponse.json({
        error: 'Ya tienes un anuncio activo con un título similar. Considera editarlo en lugar de crear uno nuevo.',
      }, { status: 409 })
    }
    if (!description || description.trim().length < 10) {
      return NextResponse.json({ error: 'Descripción muy corta' }, { status: 400 })
    }
    if (price === undefined || price === null || Number.isNaN(Number(price))) {
      return NextResponse.json({ error: 'Precio inválido' }, { status: 400 })
    }
    if (!category) {
      return NextResponse.json({ error: 'Categoría requerida' }, { status: 400 })
    }
    if (!contactName || !contactPhone) {
      return NextResponse.json({ error: 'Contacto requerido' }, { status: 400 })
    }
    // Validar telefono formato Costa Rica (8 digitos, permite guiones/espacios)
    const phoneDigits = contactPhone.replace(/[^0-9]/g, '')
    if (phoneDigits.length < 8 || phoneDigits.length > 11) {
      return NextResponse.json({ error: 'Teléfono inválido. Usa formato costa ricense: 8888-8888' }, { status: 400 })
    }

    const coords = DISTRICT_COORDS[location] ?? DISTRICT_COORDS['San Pedro']

    const listing = await db.listing.create({
      data: {
        type,
        title: title.trim(),
        description: description.trim(),
        price: Number(price),
        currency: currency ?? 'CRC',
        category,
        condition: condition ?? 'usado',
        location: location ?? 'Poás',
        lat: coords.lat + (Math.random() - 0.5) * 0.012, // dispersión
        lng: coords.lng + (Math.random() - 0.5) * 0.012,
        imageUrl: gallery[0] ?? null, // primera foto como preview (compat)
        images: gallery,               // galeria completa
        contactName: contactName.trim(),
        contactPhone: contactPhone.trim(),
        contactWhatsapp: contactWhatsapp?.trim() ?? null,
        status: 'activo',
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 dias
        userId: session.user.id,
        // Campos meta por categoría
        metaKm: metaKm ? Number(metaKm) : null,
        metaYear: metaYear ? Number(metaYear) : null,
        metaBrand: metaBrand?.trim() || null,
        metaModel: metaModel?.trim() || null,
        metaAreaM2: metaAreaM2 ? Number(metaAreaM2) : null,
        metaBedrooms: metaBedrooms ? Number(metaBedrooms) : null,
        metaBathrooms: metaBathrooms ? Number(metaBathrooms) : null,
        metaSize: metaSize?.trim() || null,
        metaWeight: metaWeight?.trim() || null,
        metaCapacity: metaCapacity?.trim() || null,
        metaExperience: metaExperience ? Number(metaExperience) : null,
        // Negociación e intercambio
        negotiable: Boolean(negotiable),
        exchangeFor: exchangeFor?.trim() || null,
        delivery: Boolean(delivery),
      },
    })

    // Si es admin y quiere destacar el anuncio, aplicar promoción
    if (body.promoted && session?.user?.id) {
      const user = await db.user.findUnique({
        where: { id: session.user.id },
        select: { role: true },
      })
      if (user?.role === 'admin') {
        const until = new Date()
        until.setDate(until.getDate() + 7)
        await db.listing.update({
          where: { id: listing.id },
          data: { promoted: true, promotedUntil: until },
        })
      }
    }

    return NextResponse.json({ listing }, { status: 201 })
  } catch (error) {
    console.error('Error creating listing:', error)
    return NextResponse.json({ error: 'Error al crear anuncio' }, { status: 500 })
  }
}
