import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

// POST /api/stripe/webhook
// Recibe webhooks de Stripe cuando un pago se completa y promueve el anuncio.
// Verifica la firma con STRIPE_WEBHOOK_SECRET.
export async function POST(request: NextRequest) {
  const sig = request.headers.get('stripe-signature')
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET
  const stripeKey = process.env.STRIPE_SECRET_KEY

  if (!sig || !webhookSecret || !stripeKey) {
    return NextResponse.json({ error: 'Webhook no configurado' }, { status: 400 })
  }

  let event
  try {
    const Stripe = (await import('stripe')).default
    const stripe = new Stripe(stripeKey)
    const body = await request.text()
    event = stripe.webhooks.constructEvent(body, sig, webhookSecret)
  } catch (err: any) {
    console.error('Webhook signature verification failed:', err.message)
    return NextResponse.json({ error: `Webhook Error: ${err.message}` }, { status: 400 })
  }

  try {
    if (event.type === 'checkout.session.completed') {
      const s = event.data.object as any
      const listingId = s.metadata?.listingId
      const userId = s.metadata?.userId
      if (listingId && userId) {
        const until = new Date()
        until.setDate(until.getDate() + 7)
        await db.listing.update({
          where: { id: listingId },
          data: { promoted: true, promotedUntil: until },
        })
        console.log('Listing promoted via Stripe:', listingId)
      }
    }
    return NextResponse.json({ received: true })
  } catch (error) {
    console.error('Webhook handler error:', error)
    return NextResponse.json({ error: 'Error' }, { status: 500 })
  }
}
