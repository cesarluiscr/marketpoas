'use client'

import { useRef, useState, useEffect } from 'react'
import { RefreshCw } from 'lucide-react'

// Hook para detectar pull-to-refresh en móvil.
// Uso:
//   const { pullDistance, isRefreshing } = usePullToRefresh(onRefresh)
//   // En el componente, agregar un div con style={{ transform: `translateY(${pullDistance}px)` }}
export function usePullToRefresh(onRefresh: () => Promise<void> | void) {
  const [pullDistance, setPullDistance] = useState(0)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const startY = useRef(0)
  const pulling = useRef(false)

  useEffect(() => {
    const handleTouchStart = (e: TouchEvent) => {
      // Solo activar si estamos arriba del todo
      if (window.scrollY <= 0 && !isRefreshing) {
        startY.current = e.touches[0].clientY
        pulling.current = true
      }
    }

    const handleTouchMove = (e: TouchEvent) => {
      if (!pulling.current || isRefreshing) return
      const currentY = e.touches[0].clientY
      const diff = currentY - startY.current
      // Solo tirar hacia abajo
      if (diff > 0 && window.scrollY <= 0) {
        // Resistencia: a partir de 80px no sube mas
        const distance = Math.min(diff * 0.4, 80)
        setPullDistance(distance)
      }
    }

    const handleTouchEnd = async () => {
      if (!pulling.current) return
      pulling.current = false
      // Si paso el umbral, refrescar
      if (pullDistance > 50) {
        setIsRefreshing(true)
        setPullDistance(40)
        try {
          await onRefresh()
        } finally {
          setIsRefreshing(false)
          setPullDistance(0)
        }
      } else {
        setPullDistance(0)
      }
    }

    window.addEventListener('touchstart', handleTouchStart, { passive: true })
    window.addEventListener('touchmove', handleTouchMove, { passive: true })
    window.addEventListener('touchend', handleTouchEnd)

    return () => {
      window.removeEventListener('touchstart', handleTouchStart)
      window.removeEventListener('touchmove', handleTouchMove)
      window.removeEventListener('touchend', handleTouchEnd)
    }
  }, [pullDistance, isRefreshing, onRefresh])

  return { pullDistance, isRefreshing }
}

// Componente visual del indicador de pull-to-refresh
export function PullToRefreshIndicator({ pullDistance, isRefreshing }: { pullDistance: number; isRefreshing: boolean }) {
  if (pullDistance === 0 && !isRefreshing) return null
  return (
    <div
      className="absolute top-0 left-1/2 -translate-x-1/2 z-30 flex items-center justify-center text-[#0a3d2e]/60 transition-opacity"
      style={{
        height: pullDistance || (isRefreshing ? 40 : 0),
        opacity: pullDistance > 10 || isRefreshing ? 1 : 0,
      }}
    >
      <RefreshCw
        className={`h-5 w-5 ${isRefreshing ? 'animate-spin' : ''}`}
        style={{ transform: `rotate(${pullDistance * 4}deg)` }}
      />
    </div>
  )
}
