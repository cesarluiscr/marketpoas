import type { MetadataRoute } from 'next'

const SITE_URL = process.env.NEXTAUTH_URL || 'https://marketpoas.vercel.app'

// GET /robots.txt
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      // Bots generales: indexar la home y los anuncios, no el API ni KYC
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/data/', '/uploads/kyc/', '/admin/'],
      },
      // Bots sociales con permiso total (para que puedan previsualizar enlaces)
      {
        userAgent: ['Googlebot', 'Bingbot', 'Twitterbot', 'facebookexternalhit', 'WhatsApp'],
        allow: '/',
        disallow: ['/api/', '/data/', '/uploads/kyc/'],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}
