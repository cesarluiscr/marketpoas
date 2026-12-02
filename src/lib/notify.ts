import { db } from '@/lib/db'

// Crea una notificacion en la BD y envia push si el usuario esta suscrito.
// Uso:
//   await notify(userId, { type: 'offer', title: 'Nueva oferta', body: '...', link: '/?listing=...' })
export async function notify(
  userId: string,
  data: { type: string; title: string; body?: string; link?: string }
): Promise<void> {
  try {
    // 1. Crear en la BD
    await db.notification.create({
      data: {
        userId,
        type: data.type,
        title: data.title,
        body: data.body,
        link: data.link,
      },
    })

    // 2. Enviar push si esta suscrito (best-effort, no bloquea)
    sendPush(userId, data).catch(() => {})
  } catch (error) {
    console.error('notify error:', error)
  }
}

// Envia notificacion push web al usuario si tiene pushSubscription.
async function sendPush(
  userId: string,
  data: { type: string; title: string; body?: string; link?: string }
): Promise<void> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { pushSubscription: true },
  })
  if (!user?.pushSubscription) return

  let subscription: any
  try {
    subscription = JSON.parse(user.pushSubscription)
  } catch {
    return
  }

  // web-push requiere VAPID keys. Si no estan configuradas, salir.
  const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
  const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY
  if (!vapidPublicKey || !vapidPrivateKey) return

  try {
    const webpush = (await import('web-push')).default
    webpush.setVapidDetails(
      'mailto:admin@marketpoas.cr',
      vapidPublicKey,
      vapidPrivateKey
    )
    await webpush.sendNotification(
      subscription,
      JSON.stringify({
        title: data.title,
        body: data.body || '',
        data: { url: data.link || '/', type: data.type },
        icon: '/icon-192.png',
        badge: '/icon-192.png',
        tag: data.type,
      })
    )
  } catch (error: any) {
    // Si la suscripcion ya no es valida (410 Gone), eliminarla
    if (error?.statusCode === 410 || error?.statusCode === 404) {
      try {
        await db.user.update({
          where: { id: userId },
          data: { pushSubscription: null },
        })
      } catch {}
    } else {
      console.error('sendPush error:', error?.message || error)
    }
  }
}
