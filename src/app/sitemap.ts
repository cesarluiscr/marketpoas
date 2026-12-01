import type { MetadataRoute } from 'next'
import { db } from '@/lib/db'

const SITE_URL = process.env.NEXTAUTH_URL || 'https://marketpoas.vercel.app'

// GET /sitemap.xml - Sitemap dinamico con anuncios activos + paginas estaticas
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: new Date(),
      changeFrequency: 'hourly',
      priority: 1,
    },
  ]

  try {
    // Anuncios activos (cada uno con su deep link ?listing=ID)
    const listings = await db.listing.findMany({
      where: { status: 'activo' },
      select: { id: true, updatedAt: true },
      take: 500,
    })
    for (const l of listings) {
      entries.push({
        url: `${SITE_URL}/?listing=${l.id}`,
        lastModified: l.updatedAt,
        changeFrequency: 'weekly',
        priority: 0.7,
      })
    }
  } catch {
    // Si la BD no esta disponible, devolver solo la home
  }

  return entries
}
