import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import type { Metadata } from 'next'

export const dynamic = 'force-dynamic'

// Genera metadata dinamica para cada anuncio (SEO + Schema.org)
export async function generateMetadata(
  { params }: { params: Promise<{ id: string }> }
): Promise<Metadata> {
  const { id } = await params
  try {
    const listing = await db.listing.findUnique({
      where: { id },
      select: { title: true, description: true, price: true, location: true, imageUrl: true, type: true },
    })
    if (!listing) return { title: 'Anuncio no encontrado · MarketPoás' }

    const siteUrl = process.env.NEXTAUTH_URL || 'https://marketpoas.vercel.app'
    const priceStr = `₡${listing.price.toLocaleString('es-CR')}`

    return {
      title: `${listing.title} - ${priceStr} · MarketPoás`,
      description: listing.description?.slice(0, 160) || `Anuncio en Poás, ${listing.location}`,
      openGraph: {
        title: `${listing.title} - ${priceStr}`,
        description: listing.description?.slice(0, 160) || `Anuncio en Poás, ${listing.location}`,
        type: 'website',
        url: `${siteUrl}/anuncio/${id}`,
        images: listing.imageUrl ? [{ url: listing.imageUrl, width: 512, height: 512, alt: listing.title }] : [{ url: '/icon-512.png' }],
        siteName: 'MarketPoás',
        locale: 'es_CR',
      },
      twitter: {
        card: 'summary_large_image',
        title: `${listing.title} - ${priceStr}`,
        description: listing.description?.slice(0, 160) || `Anuncio en Poás`,
        images: listing.imageUrl ? [listing.imageUrl] : ['/icon-512.png'],
      },
      alternates: { canonical: `/anuncio/${id}` },
    }
  } catch {
    return { title: 'MarketPoás' }
  }
}

// GET /anuncio/[id] - Pagina individual del anuncio (SSR para SEO)
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const siteUrl = process.env.NEXTAUTH_URL || 'https://marketpoas.vercel.app'

  try {
    const listing = await db.listing.findUnique({
      where: { id },
      include: {
        user: { select: { name: true, image: true, phone: true } },
      },
    })

    if (!listing) {
      return new NextResponse('Anuncio no encontrado', { status: 404 })
    }

    const priceStr = `₡${listing.price.toLocaleString('es-CR')}`
    const ogImage = listing.imageUrl || `${siteUrl}/icon-512.png`

    // Schema.org JSON-LD para el anuncio (rich snippets en Google)
    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': listing.type === 'venta' ? 'Offer' : 'Demand',
      name: listing.title,
      description: listing.description,
      price: listing.price,
      priceCurrency: 'CRC',
      availability: listing.status === 'activo' ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      url: `${siteUrl}/anuncio/${id}`,
      image: ogImage,
      seller: {
        '@type': 'Person',
        name: listing.contactName,
      },
      areaServed: {
        '@type': 'AdministrativeArea',
        name: `Cantón de Poás, ${listing.location}`,
      },
    }

    // HTML minimo para SEO + meta tags + JSON-LD
    // El usuario vera la app normal, pero Google indexa esta pagina.
    const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${listing.title} - ${priceStr} · MarketPoás</title>
<meta name="description" content="${(listing.description || '').slice(0, 160).replace(/"/g, '&quot;')}">
<meta property="og:title" content="${listing.title} - ${priceStr}">
<meta property="og:description" content="${(listing.description || '').slice(0, 160).replace(/"/g, '&quot;')}">
<meta property="og:image" content="${ogImage}">
<meta property="og:url" content="${siteUrl}/anuncio/${id}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="MarketPoás">
<meta property="og:locale" content="es_CR">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${listing.title} - ${priceStr}">
<meta name="twitter:description" content="${(listing.description || '').slice(0, 160).replace(/"/g, '&quot;')}">
<meta name="twitter:image" content="${ogImage}">
<link rel="canonical" href="${siteUrl}/anuncio/${id}">
<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
<script>window.location.href='/?listing=${id}';</script>
</head>
<body>
<noscript>
<h1>${listing.title}</h1>
<p>${priceStr} - ${listing.type === 'venta' ? 'Se vende' : 'Se compra'}</p>
<p>${listing.description || ''}</p>
<p>Ubicación: ${listing.location}, Cantón de Poás, Costa Rica</p>
<p>Contacto: ${listing.contactName}</p>
<p><a href="/?listing=${id}">Ver en MarketPoás</a></p>
</noscript>
</body>
</html>`

    return new NextResponse(html, {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store, must-revalidate',
      },
    })
  } catch (error) {
    console.error('Anuncio page error:', error)
    return new NextResponse('Error', { status: 500 })
  }
}
