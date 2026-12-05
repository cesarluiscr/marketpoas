'use client'

import { useState, useEffect, useRef } from 'react'
import { Bell, Check, X } from 'lucide-react'
import { formatRelativeTime } from '@/lib/market'
import { useToast } from '@/hooks/use-toast'

export function NotificationBell({ session }: { session: any }) {
  const [open, setOpen] = useState(false)
  const [notifications, setNotifications] = useState<any[]>([])
  const [unread, setUnread] = useState(0)
  const [loading, setLoading] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const { toast } = useToast()

  useEffect(() => {
    if (!session?.user) return
    fetchNotifications()
  }, [session?.user])

  // Cerrar al hacer clic fuera
  useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  const fetchNotifications = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/notifications')
      if (res.ok) {
        const data = await res.json()
        setNotifications(data.notifications || [])
        setUnread(data.unread || 0)
      }
    } catch {}
    finally { setLoading(false) }
  }

  const handleMarkAllRead = async () => {
    try {
      await fetch('/api/notifications', { method: 'PATCH' })
      setUnread(0)
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
      toast({ title: 'Notificaciones marcadas como leídas' })
    } catch {}
  }

  if (!session?.user) return null

  return (
    <div className="relative shrink-0" ref={ref}>
      <button
        onClick={() => { setOpen(!open); if (!open) fetchNotifications() }}
        className="relative h-9 w-9 sm:h-11 sm:w-11 rounded-full text-[#0a3d2e]/60 hover:text-[#0a3d2e] hover:bg-[#0a3d2e]/5 flex items-center justify-center transition-colors"
        aria-label={`Notificaciones${unread > 0 ? ` (${unread} sin leer)` : ''}`}
        title="Notificaciones"
      >
        <Bell className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute top-1 right-1 h-4 min-w-4 px-1 bg-[#c2185b] text-white text-[10px] font-bold rounded-full flex items-center justify-center">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-80 max-w-[90vw] bg-white rounded-2xl shadow-volcano-lg border border-[#0a3d2e]/10 z-50 overflow-hidden">
          <div className="flex items-center justify-between p-3 border-b border-[#0a3d2e]/10 bg-[#fdf9ee]">
            <div className="font-semibold text-sm text-[#0a3d2e]">Notificaciones</div>
            {unread > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="text-xs text-[#1a6b4a] hover:underline flex items-center gap-1"
              >
                <Check className="h-3 w-3" /> Marcar leídas
              </button>
            )}
          </div>
          <div className="max-h-80 overflow-y-auto">
            {loading ? (
              <div className="p-6 text-center text-sm text-[#0a3d2e]/60">Cargando...</div>
            ) : notifications.length === 0 ? (
              <div className="p-6 text-center text-sm text-[#0a3d2e]/60">
                <Bell className="h-8 w-8 mx-auto mb-2 opacity-20" />
                No tienes notificaciones
              </div>
            ) : (
              notifications.slice(0, 20).map((n) => (
                <a
                  key={n.id}
                  href={n.link || '#'}
                  onClick={(e) => { if (n.link) { e.preventDefault(); window.history.pushState({}, '', n.link); setOpen(false) } }}
                  className={`flex items-start gap-2 p-3 border-b border-[#0a3d2e]/5 hover:bg-[#0a3d2e]/5 transition-colors ${n.read ? 'opacity-60' : ''}`}
                >
                  {!n.read && <div className="h-2 w-2 rounded-full bg-[#c2185b] shrink-0 mt-1.5" />}
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold text-[#0a3d2e]">{n.title}</div>
                    {n.body && <div className="text-xs text-[#0a3d2e]/60 truncate">{n.body}</div>}
                    <div className="text-[10px] text-[#0a3d2e]/40 mt-0.5">{formatRelativeTime(n.createdAt)}</div>
                  </div>
                </a>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
