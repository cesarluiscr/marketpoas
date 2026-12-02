'use client'

import { useEffect, useState } from 'react'

// Hook para gestionar la suscripcion a notificaciones push.
// Uso en un componente cliente:
//   const { isSupported, permission, subscribe } = usePushNotifications()
export function usePushNotifications(session: any) {
  const [isSupported, setIsSupported] = useState(false)
  const [permission, setPermission] = useState<NotificationPermission>('default')
  const [isSubscribed, setIsSubscribed] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined') return
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return
    setIsSupported(true)
    setPermission(Notification.permission)

    // Verificar si ya esta suscrito
    if (session?.user) {
      navigator.serviceWorker.ready
        .then((reg) => reg.pushManager.getSubscription())
        .then((sub) => setIsSubscribed(!!sub))
        .catch(() => {})
    }
  }, [session?.user])

  const subscribe = async (): Promise<boolean> => {
    if (!isSupported || !session?.user) return false
    try {
      const perm = await Notification.requestPermission()
      setPermission(perm)
      if (perm !== 'granted') return false

      const reg = await navigator.serviceWorker.ready
      // Usar la VAPID public key (inyectada por Next.js desde env)
      const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
      if (!vapidKey) {
        console.warn('VAPID public key no configurada')
        return false
      }
      // Convertir base64url a Uint8Array
      const applicationServerKey = urlBase64ToUint8Array(vapidKey) as unknown as BufferSource
      const subscription = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey,
      })

      // Enviar suscripcion al backend
      const res = await fetch('/api/me/push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscription }),
      })
      if (res.ok) {
        setIsSubscribed(true)
        return true
      }
      return false
    } catch (e) {
      console.error('Push subscribe error:', e)
      return false
    }
  }

  const unsubscribe = async (): Promise<boolean> => {
    try {
      const reg = await navigator.serviceWorker.ready
      const sub = await reg.pushManager.getSubscription()
      if (sub) await sub.unsubscribe()
      await fetch('/api/me/push', { method: 'DELETE' })
      setIsSubscribed(false)
      return true
    } catch {
      return false
    }
  }

  return { isSupported, permission, isSubscribed, subscribe, unsubscribe }
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  const arr = new Uint8Array(rawData.length)
  for (let i = 0; i < rawData.length; i++) arr[i] = rawData.charCodeAt(i)
  return arr
}
