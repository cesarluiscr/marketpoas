import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export const dynamic = 'force-dynamic'

// POST /api/stripe/create-promotion-checkout
// Body: { listingId } - crea una sesion de Stripe Checkout para destacar el anuncio 7 dias.
// Requiere STRIPE_SECRET_KEY en env.
// Precio: $2 USD (configurable via env STRIPE_PROMOTION_PRICE en centavos, default 200)
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Debes iniciar sesión' }, { status: 401 })
    }
    const userId = (session.user as any).id as string

    const body = await request.json()
    const { listingId } = body
    if (!listingId) {
      return NextResponse.json({ error: 'listingId requerido' }, { status: 400 })
    }

    // Verificar ownership del listing
    const listing = await db.listing.findUnique({ where: { id: listingId } })
    if (!listing) return NextResponse.json({ error: 'Anuncio no encontrado' }, { status: 404 })
    if (!listing.userId || listing.userId !== userId) {
      return NextResponse.json({ error: 'No tienes permiso' }, { status: 403 })
    }

    const stripeKey = process.env.STRIPE_SECRET_KEY
    if (!stripeKey) {
      return NextResponse.json({
        error: 'Pagos no configurados todavía. Configura STRIPE_SECRET_KEY en Vercel para activar promociones pagadas.',
      }, { status: 503 })
    }

    const price = parseInt(process.env.STRIPE_PROMOTION_PRICE || '200') // $2.00 en centavos
    const origin = request.headers.get('origin') || 'https://marketpoas.vercel.app'

    const Stripe = (await import('stripe')).default
    const stripe = new Stripe(stripeKey)

    const checkoutSession = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: 'Promoción de anuncio (7 días)',
              description: `Destaca: ${listing.title}`,
            },
            unit_amount: price,
          },
          quantity: 1,
        },
      ],
      metadata: { listingId, userId },
      success_url: `${origin}/?listing=${listingId}&payment=success`,
      cancel_url: `${origin}/?listing=${listingId}&payment=cancel`,
    })

    return NextResponse.json({ url: checkoutSession.url })
  } catch (error) {
    console.error('Stripe checkout error:', error)
    return NextResponse.json({ error: 'Error al crear sesión de pago' }, { status: 500 })
  }
}
