'use client'

import { useState, useEffect } from 'react'
import { Wifi, WifiOff } from 'lucide-react'

// Detecta si la conexion es lenta (>3s para el primer fetch) o si esta offline.
// Muestra un banner sutil en la parte superior.
export function ConnectionStatus() {
  const [slow, setSlow] = useState(false)
  const [offline, setOffline] = useState(false)

  useEffect(() => {
    if (typeof navigator === 'undefined') return

    // Detectar offline
    const updateOnline = () => setOffline(!navigator.onLine)
    updateOnline()
    window.addEventListener('online', updateOnline)
    window.addEventListener('offline', updateOnline)

    // Detectar conexion lenta con Network Information API
    const conn = (navigator as any).connection || (navigator as any).mozConnection || (navigator as any).webkitConnection
    if (conn) {
      if (conn.effectiveType === '2g' || conn.effectiveType === 'slow-2g') {
        setSlow(true)
      }
      const updateConn = () => {
        setSlow(conn.effectiveType === '2g' || conn.effectiveType === 'slow-2g')
      }
      conn.addEventListener('change', updateConn)
      return () => {
        conn.removeEventListener('change', updateConn)
        window.removeEventListener('online', updateOnline)
        window.removeEventListener('offline', updateOnline)
      }
    }

    return () => {
      window.removeEventListener('online', updateOnline)
      window.removeEventListener('offline', updateOnline)
    }
  }, [])

  if (offline) {
    return (
      <div className="fixed top-0 inset-x-0 z-[35] bg-red-600 text-white text-center text-xs py-1.5 px-4 flex items-center justify-center gap-1.5" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 6px)' }}>
        <WifiOff className="h-3.5 w-3.5 shrink-0" />
        Sin conexión a internet. Algunas funciones pueden no estar disponibles.
      </div>
    )
  }

  if (slow) {
    return (
      <div className="fixed top-0 inset-x-0 z-[35] bg-amber-500 text-white text-center text-xs py-1.5 px-4 flex items-center justify-center gap-1.5" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 6px)' }}>
        <Wifi className="h-3.5 w-3.5 shrink-0" />
        Conexión lenta detectada. La app puede tardar más de lo normal.
      </div>
    )
  }

  return null
}
