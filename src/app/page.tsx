'use client'

import { useState, useRef, useEffect, useCallback, useMemo, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { useSession, signIn, signOut } from 'next-auth/react'
import { useToast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Toaster } from '@/components/ui/toaster'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  Home as HomeIcon,
  Map as MapIcon,
  MessageSquare,
  User as UserIcon,
  LogOut,
  Plus,
  X,
  Mountain,
  Search,
  Sun,
  Moon,
  Sparkles,
  Shield,
  RefreshCw,
  Mic,
} from 'lucide-react'
import type { Listing } from '@/lib/market'
import type { ConversationWithMeta, Message } from '@/components/market/types'
import { io, Socket } from 'socket.io-client'
import { useTheme } from '@/components/theme-provider'
import { useI18n } from '@/lib/i18n'

import HomeTab from '@/components/market/home-tab'
import MapTab from '@/components/market/map-tab'
import ChatTab from '@/components/market/chat-tab'
import MineTab from '@/components/market/mine-tab'
import CommunityTab from '@/components/market/community-tab'
import AdminTab from '@/components/market/admin-tab'
import PublishModal from '@/components/market/publish-modal'
import ListingDetailModal from '@/components/market/listing-detail'
import LoginModal from '@/components/market/login-modal'
import { OnboardingModal, useOnboarding } from '@/components/market/onboarding-modal'
import { usePullToRefresh, PullToRefreshIndicator } from '@/hooks/use-pull-to-refresh'
import { ConnectionStatus } from '@/components/market/connection-status'
import { NotificationBell } from '@/components/market/notification-bell'
import { Chatbot } from '@/components/market/chatbot'

type Tab = 'home' | 'map' | 'chat' | 'mine' | 'community' | 'admin'

export default function Home() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#fdf9ee]" />}>
      <HomeContent />
    </Suspense>
  )
}

function HomeContent() {
  const { data: session, status } = useSession()
  const { theme, toggleTheme } = useTheme()
  const { locale, setLocale } = useI18n()
  const { toast } = useToast()
  const { showOnboarding, setShowOnboarding } = useOnboarding()

  // Escuchar boton "¿Cómo funciona?" desde la home
  useEffect(() => {
    const handler = () => setShowOnboarding(true)
    window.addEventListener('open-onboarding', handler)
    return () => window.removeEventListener('open-onboarding', handler)
  }, [])
  const { pullDistance, isRefreshing } = usePullToRefresh(async () => {
    await fetchListings()
    await fetchStats()
  })

  const [tab, setTab] = useState<Tab>('home')
  const [listings, setListings] = useState<Listing[]>([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({ total: 0, venta: 0, compra: 0 })
  const [unreadCount, setUnreadCount] = useState(0)
  const [notifUnread, setNotifUnread] = useState(0)

  const [searchQuery, setSearchQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<'todas' | 'venta' | 'compra'>('todas')
  const [categoryFilter, setCategoryFilter] = useState<string>('todas')
  const [locationFilter, setLocationFilter] = useState<string>('todas')
  const [sortBy, setSortBy] = useState<'recent' | 'price_asc' | 'price_desc'>('recent')
  const [minPrice, setMinPrice] = useState<string>('')
  const [maxPrice, setMaxPrice] = useState<string>('')
  const [conditionFilter, setConditionFilter] = useState<string>('todas')

  const [selectedListing, setSelectedListing] = useState<Listing | null>(null)
  const [publishOpen, setPublishOpen] = useState(false)
  const [loginOpen, setLoginOpen] = useState(false)
  const [loginMode, setLoginMode] = useState<'login' | 'register' | 'admin'>('login')

  const [favoriteIds, setFavoriteIds] = useState<string[]>([])
  const [userRole, setUserRole] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Cargar rol del usuario al iniciar sesión
  useEffect(() => {
    if (!session) {
      setUserRole(null)
      return
    }
    fetch('/api/me')
      .then((r) => r.ok ? r.json() : { user: null })
      .then((data) => setUserRole(data.user?.role || null))
      .catch(() => {})
  }, [session])

  const isAdmin = userRole === 'admin'

  const [conversations, setConversations] = useState<ConversationWithMeta[]>([])
  const [activeConversation, setActiveConversation] = useState<ConversationWithMeta | null>(null)
  const [activeMessages, setActiveMessages] = useState<Message[]>([])
  const socketRef = useRef<Socket | null>(null)

  const [hasMoreListings, setHasMoreListings] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)

  const fetchListings = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (typeFilter !== 'todas') params.set('type', typeFilter)
      if (categoryFilter !== 'todas') params.set('category', categoryFilter)
      if (locationFilter !== 'todas') params.set('location', locationFilter)
      if (searchQuery.trim()) params.set('search', searchQuery.trim())
      if (minPrice) params.set('minPrice', minPrice)
      if (maxPrice) params.set('maxPrice', maxPrice)
      if (conditionFilter !== 'todas') params.set('condition', conditionFilter)
      params.set('sort', sortBy)
      params.set('limit', '20')
      params.set('offset', '0')
      const res = await fetch(`/api/listings?${params.toString()}`)
      const data = await res.json()
      if (res.ok) {
        setListings(data.listings)
        setHasMoreListings(!!data.hasMore)
      } else {
        // No mostrar toast de error al cargar anuncios - solo mostrar lista vacia
        setListings([])
        setHasMoreListings(false)
      }
    } catch {
      // Error de red: mostrar lista vacia sin toast
      setListings([])
      setHasMoreListings(false)
    } finally {
      setLoading(false)
    }
  }, [typeFilter, categoryFilter, locationFilter, searchQuery, sortBy, toast, minPrice, maxPrice, conditionFilter])

  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMoreListings) return
    setLoadingMore(true)
    try {
      const params = new URLSearchParams()
      if (typeFilter !== 'todas') params.set('type', typeFilter)
      if (categoryFilter !== 'todas') params.set('category', categoryFilter)
      if (locationFilter !== 'todas') params.set('location', locationFilter)
      if (searchQuery.trim()) params.set('search', searchQuery.trim())
      if (minPrice) params.set('minPrice', minPrice)
      if (maxPrice) params.set('maxPrice', maxPrice)
      if (conditionFilter !== 'todas') params.set('condition', conditionFilter)
      params.set('sort', sortBy)
      params.set('limit', '20')
      params.set('offset', String(listings.length))
      const res = await fetch(`/api/listings?${params.toString()}`)
      const data = await res.json()
      if (res.ok) {
        setListings((prev) => [...prev, ...data.listings])
        setHasMoreListings(!!data.hasMore)
      }
    } catch {
      // Error de red al cargar mas: no mostrar toast
      setHasMoreListings(false)
    } finally {
      setLoadingMore(false)
    }
  }, [typeFilter, categoryFilter, locationFilter, searchQuery, sortBy, listings.length, loadingMore, hasMoreListings, toast, minPrice, maxPrice, conditionFilter])

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch('/api/stats')
      if (res.ok) setStats(await res.json())
    } catch {}
  }, [])

  const fetchUnread = useCallback(async () => {
    if (status !== 'authenticated') {
      setUnreadCount(0)
      setNotifUnread(0)
      return
    }
    try {
      const [unreadRes, notifRes] = await Promise.all([
        fetch('/api/me/unread'),
        fetch('/api/notifications'),
      ])
      if (unreadRes.ok) {
        const data = await unreadRes.json()
        setUnreadCount(data.unread ?? 0)
      }
      if (notifRes.ok) {
        const data = await notifRes.json()
        setNotifUnread(data.unread ?? 0)
      }
    } catch {}
  }, [status])

  const fetchConversations = useCallback(async () => {
    if (status !== 'authenticated') {
      setConversations([])
      return
    }
    try {
      const res = await fetch('/api/conversations')
      if (res.ok) {
        const data = await res.json()
        setConversations(data.conversations || [])
        fetchUnread()
      }
    } catch {}
  }, [status, fetchUnread])

  useEffect(() => { fetchListings() }, [fetchListings])
  useEffect(() => { fetchStats() }, [fetchStats])
  useEffect(() => { fetchUnread() }, [fetchUnread])
  useEffect(() => {
    if (tab === 'chat') fetchConversations()
  }, [tab, fetchConversations])

  // Deep link: abrir anuncio desde ?listing=ID (para compartir)
  const searchParams = useSearchParams()
  const router = useRouter()
  useEffect(() => {
    const id = searchParams.get('listing')
    if (!id || typeof window === 'undefined') return
    // Evitar re-fetch si ya tenemos el anuncio abierto
    if (selectedListing?.id === id) return
    fetch(`/api/listings/${id}`)
      .then((r) => r.ok ? r.json() : null)
      .then((data) => {
        if (data?.listing) {
          setSelectedListing(data.listing)
        }
      })
      .catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

  // Limpiar el ?listing=ID de la URL al cerrar el modal
  const closeListing = useCallback(() => {
    setSelectedListing(null)
    if (searchParams.get('listing')) {
      const url = new URL(window.location.href)
      url.searchParams.delete('listing')
      router.replace(url.pathname + (url.search || ''), { scroll: false })
    }
  }, [searchParams, router])

  // Cargar favoritos al iniciar sesión
  useEffect(() => {
    if (session) {
      fetch('/api/favorites/list')
        .then((r) => r.ok ? r.json() : { listings: [] })
        .then((data) => setFavoriteIds(data.listings.map((l: any) => l.id)))
        .catch(() => {})
    } else {
      setFavoriteIds([])
    }
  }, [session])

  // Confirmar antes de salir si hay cambios sin guardar
  useEffect(() => {
    if (typeof window === 'undefined') return
    const handler = (e: BeforeUnloadEvent) => {
      if (publishOpen || loginOpen) {
        e.preventDefault()
        e.returnValue = ''
        return ''
      }
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [publishOpen, loginOpen])

  // Service Worker (PWA)
  useEffect(() => {
    if (typeof window === 'undefined') return
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {})
    }
  }, [])

  // Socket.io - conecta solo cuando se abre una conversacion
  useEffect(() => {
    if (!session || !activeConversation) return
    if (socketRef.current) return
    const socket = io({ transports: ['websocket', 'polling'], reconnection: true })
    socketRef.current = socket
    return () => {
      socket.disconnect()
      socketRef.current = null
    }
  }, [session, activeConversation])

  // Pedir token firmado y unirse a la conversacion
  useEffect(() => {
    if (!socketRef.current || !activeConversation) return
    let cancelled = false
    fetch(`/api/chat/token?conversationId=${activeConversation.id}`)
      .then((r) => r.ok ? r.json() : null)
      .then((data) => {
        if (cancelled || !data?.signature) return
        socketRef.current?.emit('join_conversation', {
          conversationId: activeConversation.id,
          signature: data.signature,
        })
      })
      .catch(() => {})
    return () => {
      cancelled = true
      socketRef.current?.emit('leave_conversation', activeConversation.id)
    }
  }, [activeConversation])

  useEffect(() => {
    if (!socketRef.current) return
    const socket = socketRef.current
    const handler = (message: Message) => {
      if (activeConversation && message.conversationId === activeConversation.id) {
        setActiveMessages((prev) => [...prev, message])
      } else {
        // Toast de nuevo mensaje si no estamos en esa conversacion
        const conv = conversations.find((c) => c.id === message.conversationId)
        const otherName = conv
          ? (conv.fromUser.id === (session?.user as any)?.id ? conv.toUser.name : conv.fromUser.name) || 'Alguien'
          : 'Alguien'
        toast({ title: `Nuevo mensaje de ${otherName}`, description: message.body?.slice(0, 80) })
      }
      fetchConversations()
      fetchUnread()
    }
    socket.on('new_message', handler)
    return () => { socket.off('new_message', handler) }
  }, [activeConversation, fetchConversations, fetchUnread, conversations, session?.user, toast])

  // Debounced search con indicador visual
  const [searching, setSearching] = useState(false)
  const [searchHistory, setSearchHistory] = useState<string[]>([])

  // Cargar historial de busqueda del localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('marketpoas-search-history')
      if (saved) setSearchHistory(JSON.parse(saved).slice(0, 5))
    } catch {}
  }, [])

  // Guardar en historial cuando se busca
  useEffect(() => {
    if (!searchQuery.trim() || searchQuery.trim().length < 3) return
    setSearchHistory((prev) => {
      const next = [searchQuery.trim(), ...prev.filter((s) => s !== searchQuery.trim())].slice(0, 5)
      try { localStorage.setItem('marketpoas-search-history', JSON.stringify(next)) } catch {}
      return next
    })
  }, [searchQuery])
  useEffect(() => {
    if (!searchQuery.trim()) return
    setSearching(true)
    const t = setTimeout(() => { fetchListings(); setSearching(false) }, 300)
    return () => { clearTimeout(t); setSearching(false) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery])

  const hasActiveFilters = useMemo(
    () =>
      typeFilter !== 'todas' ||
      categoryFilter !== 'todas' ||
      locationFilter !== 'todas' ||
      searchQuery.trim() !== '' ||
      minPrice !== '' ||
      maxPrice !== '' ||
      conditionFilter !== 'todas',
    [typeFilter, categoryFilter, locationFilter, searchQuery, minPrice, maxPrice, conditionFilter]
  )

  const clearFilters = () => {
    setTypeFilter('todas')
    setCategoryFilter('todas')
    setLocationFilter('todas')
    setSearchQuery('')
    setMinPrice('')
    setMaxPrice('')
    setConditionFilter('todas')
  }

  const handleToggleFavorite = async (listingId: string) => {
    if (!session) {
      setLoginOpen(true)
      return
    }
    try {
      const res = await fetch('/api/favorites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ listingId }),
      })
      if (res.ok) {
        const data = await res.json()
        if (data.favorited) {
          setFavoriteIds((prev) => [...prev, listingId])
        } else {
          setFavoriteIds((prev) => prev.filter((id) => id !== listingId))
        }
      }
    } catch {}
  }

  const handleNearMe = (onDone: () => void) => {
    if (!navigator.geolocation) {
      toast({ title: 'Geolocalización no disponible', variant: 'destructive' })
      onDone()
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        // Filtrar listings por cercanía (usar los listings actuales con lat/lng)
        const { latitude, longitude } = pos.coords
        // Calcular distancia y ordenar por cercanía
        const sorted = [...listings]
          .map((l) => {
            const dist = l.lat && l.lng
              ? Math.sqrt(Math.pow(l.lat - latitude, 2) + Math.pow(l.lng - longitude, 2))
              : 999
            return { l, dist }
          })
          .sort((a, b) => a.dist - b.dist)
          .map((x) => x.l)
        setListings(sorted)
        toast({
          title: 'Cerca de ti',
          description: `Anuncios ordenados por distancia a tu ubicación`,
        })
        onDone()
      },
      (err) => {
        toast({ title: 'No se pudo obtener tu ubicación', variant: 'destructive' })
        onDone()
      },
      { enableHighAccuracy: true, timeout: 8000 }
    )
  }

  const handleSaveSearch = async () => {
    if (!session) {
      setLoginOpen(true)
      return
    }
    // Generar nombre automático
    const parts: string[] = []
    if (searchQuery.trim()) parts.push(`"${searchQuery.trim()}"`)
    if (typeFilter !== 'todas') parts.push(typeFilter === 'venta' ? 'Vender' : 'Comprar')
    if (categoryFilter !== 'todas') parts.push(categoryFilter)
    if (locationFilter !== 'todas') parts.push(locationFilter)
    const name = parts.length > 0 ? parts.join(' · ') : 'Mi búsqueda'

    try {
      const res = await fetch('/api/saved-searches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          search: searchQuery.trim() || null,
          type: typeFilter !== 'todas' ? typeFilter : null,
          category: categoryFilter !== 'todas' ? categoryFilter : null,
          location: locationFilter !== 'todas' ? locationFilter : null,
        }),
      })
      if (res.ok) {
        toast({
          title: 'Búsqueda guardada',
          description: 'Te avisaremos cuando aparezcan nuevos anuncios que coincidan',
        })
      } else {
        const data = await res.json()
        toast({ title: 'Error', description: data.error, variant: 'destructive' })
      }
    } catch {
      toast({ title: 'Error de red', variant: 'destructive' })
    }
  }

  const handleOpenChat = async (listing: Listing) => {
    if (!session) {
      setLoginOpen(true)
      return
    }
    if (!listing.userId) {
      toast({
        title: 'Chat no disponible',
        description: 'Este anuncio fue publicado antes del sistema de usuarios. Usa el teléfono/WhatsApp.',
        variant: 'destructive',
      })
      return
    }
    if (listing.userId === (session.user as any).id) {
      toast({ title: 'Es tu propio anuncio', description: 'Abre el chat desde la pestaña Chat' })
      return
    }
    try {
      const res = await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ listingId: listing.id }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast({ title: 'Error', description: data.error, variant: 'destructive' })
        return
      }
      setSelectedListing(null)
      setTab('chat')
      // Fetch messages
      const msgRes = await fetch(`/api/conversations/${data.conversation.id}/messages`)
      if (msgRes.ok) {
        const msgData = await msgRes.json()
        setActiveConversation(msgData.conversation)
        setActiveMessages(msgData.messages)
      }
    } catch {
      toast({ title: 'Error de red', variant: 'destructive' })
    }
  }

  const fetchMessages = useCallback(async (convId: string) => {
    try {
      const res = await fetch(`/api/conversations/${convId}/messages`)
      const data = await res.json()
      if (res.ok) {
        setActiveConversation(data.conversation)
        setActiveMessages(data.messages)
      }
    } catch {}
  }, [])

  const onSelectConversation = (c: ConversationWithMeta) => {
    setActiveConversation(c)
    fetchMessages(c.id)
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#fdf9ee] pattern-coffee pb-16 lg:pb-0 relative">
      <ConnectionStatus />
      <PullToRefreshIndicator pullDistance={pullDistance} isRefreshing={isRefreshing} />
      {/* HEADER */}
      <header className="sticky top-0 z-40 w-full border-b border-[#0a3d2e]/10 glass" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        {/* Fila 1: logo + botones (sin buscador en mobile) */}
        <div className="mx-auto max-w-6xl px-2 sm:px-4 py-2 sm:py-2.5 flex items-center gap-1.5 sm:gap-3">
          <button
            onClick={() => { clearFilters(); setSortBy('recent'); setTab('home') }}
            className="flex items-center gap-2 sm:gap-2.5 shrink-0"
            aria-label="MarketPoás inicio"
          >
            <div className="relative h-8 w-8 sm:h-10 sm:w-10 rounded-xl sm:rounded-2xl bg-gradient-to-br from-[#0a3d2e] via-[#1a6b4a] to-[#2d8a6a] flex items-center justify-center shadow-volcano overflow-hidden shrink-0">
              <svg viewBox="0 0 40 40" className="h-full w-full p-1.5" fill="none">
                <circle cx="29" cy="13" r="3.5" fill="#d4a017" opacity="0.85" />
                <path d="M2 32 L12 18 L20 26 L26 22 L38 32 Z" fill="#fdf9ee" opacity="0.95" />
                <path d="M10 32 L20 8 L30 32 Z" fill="#fdf9ee" />
                <ellipse cx="20" cy="11" rx="4" ry="1.5" fill="#1e3a5f" />
                <path d="M16 13 L20 8 L24 13 L22 14 L20 12.5 L18 14 Z" fill="#1e3a5f" />
              </svg>
            </div>
            <div className="hidden sm:block text-left leading-tight">
              <div className="font-bold text-lg tracking-tight text-[#0a3d2e]">
                Market<span className="text-[#1a6b4a]">Poás</span>
              </div>
              <div className="text-[10px] text-[#0a3d2e]/60 -mt-0.5 font-medium tracking-wide uppercase">
                Cantón de Poás · CR
              </div>
            </div>
          </button>

          {/* Buscador - desktop (en la misma línea) */}
          {(tab === 'home' || tab === 'map') && (
            <div className="hidden sm:flex flex-1 relative min-w-0">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-[#0a3d2e]/40 pointer-events-none z-10" />
              <Input
                type="search"
                placeholder="Buscar anuncios en Poás..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-11 pr-10 h-11 border-[#0a3d2e]/15 bg-white/70 focus-visible:ring-[#1a6b4a] focus-visible:border-[#1a6b4a] rounded-xl placeholder:text-[#0a3d2e]/50"
                aria-label="Buscar anuncios en MarketPoás"
              />
              {searching && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  <RefreshCw className="h-4 w-4 text-[#1a6b4a] animate-spin" />
                </div>
              )}
              {!searching && searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-[#0a3d2e]/40 hover:text-[#0a3d2e] rounded-md hover:bg-[#0a3d2e]/5 transition-colors"
                  aria-label="Borrar búsqueda"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              {!searchQuery && (
                <button
                  onClick={() => {
                    try {
                      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
                      if (!SpeechRecognition) { toast({ title: 'Búsqueda por voz no disponible', description: 'Usa Chrome o Edge', variant: 'destructive' }); return }
                      const recognition = new SpeechRecognition()
                      recognition.lang = 'es-CR'
                      recognition.interimResults = false
                      recognition.onresult = (e: any) => setSearchQuery(e.results[0][0].transcript)
                      recognition.onerror = () => toast({ title: 'No se pudo escuchar', variant: 'destructive' })
                      recognition.start()
                      toast({ title: 'Habla ahora... 🎤' })
                    } catch { toast({ title: 'Error de micrófono', variant: 'destructive' }) }
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-[#1a6b4a] hover:text-[#0a3d2e] rounded-md hover:bg-[#1a6b4a]/10 transition-colors"
                  aria-label="Buscar por voz"
                  title="Buscar por voz"
                >
                  <Mic className="h-4 w-4" />
                </button>
              )}
            </div>
          )}
          <div className="flex-1 sm:hidden" />

          {/* Usuario */}
          {session ? (
            <div className="flex items-center gap-2 shrink-0">
              <Avatar className="h-9 w-9 border-2 border-[#1a6b4a]">
                <AvatarImage src={session.user?.image ?? undefined} alt={session.user?.name ?? 'User'} />
                <AvatarFallback className="bg-[#1a6b4a] text-white text-xs font-semibold">
                  {session.user?.name?.charAt(0).toUpperCase() ?? 'U'}
                </AvatarFallback>
              </Avatar>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => signOut()}
                className="text-[#0a3d2e]/60 hover:text-[#0a3d2e] hover:bg-[#0a3d2e]/5 rounded-full"
                aria-label="Cerrar sesión"
                title="Cerrar sesión"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <Button
                variant="outline"
                onClick={() => { setLoginMode('login'); setLoginOpen(true) }}
                className="border-[#0a3d2e]/15 text-[#0a3d2e] bg-white/70 hover:bg-white rounded-xl h-9 sm:h-11 gap-1.5 px-2 sm:px-3"
              >
                <UserIcon className="h-4 w-4" />
                <span className="hidden sm:inline text-sm font-semibold">Entrar</span>
              </Button>
              <Button
                variant="ghost"
                onClick={() => { setLoginMode('register'); setLoginOpen(true) }}
                className="border border-[#1a6b4a]/30 text-[#1a6b4a] hover:bg-[#1a6b4a]/5 rounded-xl h-9 sm:h-11 gap-1.5 px-2 sm:px-3"
                style={{ fontWeight: 600 }}
              >
                <span className="text-xs sm:text-sm">Registrarse</span>
              </Button>
            </div>
          )}

          {/* Toggle idioma */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => { const nl = locale === 'es' ? 'en' : 'es'; setLocale(nl); if (typeof document !== 'undefined') document.documentElement.lang = nl }}
            className="shrink-0 text-[#0a3d2e]/60 hover:text-[#0a3d2e] hover:bg-[#0a3d2e]/5 rounded-full h-9 w-9 sm:h-11 sm:w-11 text-xs font-bold"
            aria-label={locale === 'es' ? 'Cambiar a inglés' : 'Cambiar a español'}
            title={locale === 'es' ? 'Cambiar a inglés' : 'Cambiar a español'}
          >
            {locale === 'es' ? 'ES' : 'EN'}
          </Button>

          {/* Campana de notificaciones (solo logueado) */}
          {session && <NotificationBell session={session} />}

          {/* Toggle tema */}
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            className="shrink-0 text-[#0a3d2e]/60 hover:text-[#0a3d2e] hover:bg-[#0a3d2e]/5 rounded-full h-9 w-9 sm:h-11 sm:w-11"
            aria-label={theme === 'dark' ? 'Activar modo claro' : 'Activar modo oscuro'}
            title={theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
          >
            {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </Button>

          <Button
            onClick={() => (session ? setPublishOpen(true) : setLoginOpen(true))}
            className="shrink-0 bg-gradient-to-br from-[#0a3d2e] to-[#1a6b4a] hover:from-[#062920] hover:to-[#0a3d2e] text-white gap-1.5 shadow-volcano rounded-xl h-9 sm:h-11 px-2 sm:px-4"
          >
            <Plus className="h-4 w-4" strokeWidth={2.5} />
            <span className="hidden sm:inline font-semibold">Publicar</span>
          </Button>
        </div>

        {/* Fila 2: buscador en mobile (línea completa) */}
        {(tab === 'home' || tab === 'map') && (
          <div className="sm:hidden px-3 pb-2.5 relative">
            <Search className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-[#0a3d2e]/40 pointer-events-none z-10" />
            <Input
              type="search"
              placeholder="Buscar anuncios en MarketPoás..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-11 pr-10 h-12 border-[#0a3d2e]/15 bg-white/90 focus-visible:ring-[#1a6b4a] focus-visible:border-[#1a6b4a] rounded-xl placeholder:text-[#0a3d2e]/50 text-base"
              aria-label="Buscar anuncios en MarketPoás"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-5 top-1/2 -translate-y-1/2 p-1.5 text-[#0a3d2e]/40 hover:text-[#0a3d2e] rounded-md hover:bg-[#0a3d2e]/5 transition-colors"
                aria-label="Borrar búsqueda"
              >
                <X className="h-5 w-5" />
              </button>
            )}
            {/* Historial de busqueda */}
            {!searchQuery && searchHistory.length > 0 && (
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar mt-2">
                {searchHistory.map((s, i) => (
                  <button
                    key={i}
                    onClick={() => setSearchQuery(s)}
                    className="shrink-0 px-3 py-1 rounded-full text-xs font-medium bg-[#0a3d2e]/8 text-[#0a3d2e]/70 hover:bg-[#0a3d2e]/12 transition-colors"
                  >
                    🕐 {s}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </header>

      {/* CONTENT con transicion fade entre tabs */}
      <div key={tab} className="flex-1 animate-fade-in">
      {tab === 'home' && (
        <HomeTab
          listings={listings}
          loading={loading}
          stats={stats}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          typeFilter={typeFilter}
          setTypeFilter={setTypeFilter}
          categoryFilter={categoryFilter}
          setCategoryFilter={setCategoryFilter}
          locationFilter={locationFilter}
          setLocationFilter={setLocationFilter}
          sortBy={sortBy}
          setSortBy={setSortBy}
          hasActiveFilters={hasActiveFilters}
          clearFilters={clearFilters}
          onCardClick={setSelectedListing}
          onPublish={() => (session ? setPublishOpen(true) : setLoginOpen(true))}
          session={session}
          favoriteIds={favoriteIds}
          onToggleFavorite={handleToggleFavorite}
          onNearMe={handleNearMe}
          onSaveSearch={handleSaveSearch}
          hasMore={hasMoreListings}
          loadingMore={loadingMore}
          onLoadMore={loadMore}
          minPrice={minPrice}
          setMinPrice={setMinPrice}
          maxPrice={maxPrice}
          setMaxPrice={setMaxPrice}
          conditionFilter={conditionFilter}
          setConditionFilter={setConditionFilter}
          searching={searching}
        />
      )}

      {tab === 'map' && (
        <MapTab
          listings={listings}
          onCardClick={setSelectedListing}
          hasActiveFilters={hasActiveFilters}
          clearFilters={clearFilters}
        />
      )}

      {tab === 'chat' && (
        <ChatTab
          session={session}
          conversations={conversations}
          activeConversation={activeConversation}
          activeMessages={activeMessages}
          setActiveMessages={setActiveMessages}
          onSelectConversation={onSelectConversation}
          onBack={() => setActiveConversation(null)}
        />
      )}

      {tab === 'mine' && (
        <MineTab
          session={session}
          onDelete={async (id: string) => {
            setDeleteTarget(id)
          }}
          onStatusChange={async (id: string, status: string) => {
            try {
              const res = await fetch(`/api/listings/${id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status }),
              })
              if (res.ok) toast({ title: 'Estado actualizado' })
            } catch {}
          }}
          onLogin={() => setLoginOpen(true)}
        />
      )}

      {tab === 'community' && (
        <CommunityTab />
      )}

      {tab === 'admin' && isAdmin && (
        <AdminTab />
      )}

      {/* PIE MÓVIL - Tech Center CR 2026 (visible antes del bottom nav) */}
      <div className="lg:hidden text-center py-4 text-[11px] text-[#0a3d2e]/50 px-4">
        Tech Center CR 2026
      </div>

      {/* FOOTER (desktop) */}
      <footer className="hidden lg:block mt-auto bg-gradient-to-b from-[#0a3d2e] to-[#062920] text-white/90 py-6 px-4">
        <div className="mx-auto max-w-6xl text-center text-xs text-white/60">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Mountain className="h-4 w-4 text-[#d4a017]" />
            <span className="font-semibold text-white/90">MarketPoás</span>
            <span className="mx-1">·</span>
            <span>Cantón de Poás · Alajuela · Costa Rica</span>
          </div>
          Hecho con ☕ y 🍓 para los vecinos del cantón de Poás
          <div className="mt-3 pt-3 border-t border-white/10 text-white/50">
            Tech Center CR 2026
          </div>
        </div>
      </footer>
      </div>{/* fin CONTENT con fade */}

      {/* Chatbot flotante de IA */}
      <Chatbot />

      {/* BOTTOM NAV (mobile) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-[#0a3d2e]/10 px-1 py-1.5 flex items-center justify-around shadow-[0_-4px_16px_rgba(0,0,0,0.05)]" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <NavButton active={tab === 'home'} onClick={() => setTab('home')} icon={<HomeIcon className="h-5 w-5" />} label="Inicio" />
        <NavButton active={tab === 'map'} onClick={() => setTab('map')} icon={<MapIcon className="h-5 w-5" />} label="Mapa" />
        <NavButton
          active={tab === 'community'}
          onClick={() => setTab('community')}
          icon={<Sparkles className="h-5 w-5" />}
          label="Comunidad"
        />
        <NavButton
          active={tab === 'chat'}
          onClick={() => (session ? setTab('chat') : setLoginOpen(true))}
          icon={<MessageSquare className="h-5 w-5" />}
          label="Chat"
          badge={unreadCount > 0 ? unreadCount : undefined}
        />
        <NavButton
          active={tab === 'mine'}
          onClick={() => (session ? setTab('mine') : setLoginOpen(true))}
          icon={<UserIcon className="h-5 w-5" />}
          label="Míos"
          badge={notifUnread > 0 ? notifUnread : undefined}
        />
        {isAdmin && (
          <NavButton
            active={tab === 'admin'}
            onClick={() => setTab('admin')}
            icon={<Shield className="h-5 w-5" />}
            label="Admin"
          />
        )}
      </nav>

      {/* DESKTOP TAB BAR */}
      <nav className="hidden lg:flex sticky bottom-0 bg-white/95 backdrop-blur border-t border-[#0a3d2e]/10 px-2 py-2 justify-center gap-1">
        <DesktopNavButton active={tab === 'home'} onClick={() => setTab('home')} icon={<HomeIcon className="h-4 w-4" />} label="Inicio" />
        <DesktopNavButton active={tab === 'map'} onClick={() => setTab('map')} icon={<MapIcon className="h-4 w-4" />} label="Mapa del cantón" />
        <DesktopNavButton active={tab === 'community'} onClick={() => setTab('community')} icon={<Sparkles className="h-4 w-4" />} label="Comunidad" />
        <DesktopNavButton
          active={tab === 'chat'}
          onClick={() => (session ? setTab('chat') : setLoginOpen(true))}
          icon={<MessageSquare className="h-4 w-4" />}
          label="Chat"
          badge={unreadCount > 0 ? unreadCount : undefined}
        />
        <DesktopNavButton
          active={tab === 'mine'}
          onClick={() => (session ? setTab('mine') : setLoginOpen(true))}
          icon={<UserIcon className="h-4 w-4" />}
          label="Mis anuncios"
        />
        {isAdmin && (
          <DesktopNavButton
            active={tab === 'admin'}
            onClick={() => setTab('admin')}
            icon={<Shield className="h-4 w-4" />}
            label="Admin"
          />
        )}
      </nav>

      {/* MODALES */}
      {selectedListing && (
        <ListingDetailModal
          listing={selectedListing}
          session={session}
          open={!!selectedListing}
          onOpenChange={(o) => !o && closeListing()}
          onOpenChat={handleOpenChat}
          onLogin={() => { closeListing(); setLoginOpen(true) }}
          isFavorite={favoriteIds.includes(selectedListing.id)}
          onToggleFavorite={() => handleToggleFavorite(selectedListing.id)}
          onCardClick={(l: Listing) => setSelectedListing(l)}
        />
      )}

      {publishOpen && (
        <PublishModal
          open={publishOpen}
          onOpenChange={setPublishOpen}
          session={session}
          isAdmin={isAdmin}
          onPublished={(listing?: any) => {
            fetchListings()
            fetchStats()
            if (listing?.id) {
              setSelectedListing(listing)
            }
            toast({ title: '¡Anuncio publicado! 🌋', description: 'Tu anuncio ya está visible en el marketplace' })
          }}
        />
      )}

      <LoginModal open={loginOpen} onOpenChange={setLoginOpen} initialMode={loginMode} />

      {/* Onboarding para nuevos usuarios (tutorial de 3 pasos, solo la primera vez) */}
      <OnboardingModal open={showOnboarding} onOpenChange={setShowOnboarding} />

      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent className="rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-[#0a3d2e]">¿Eliminar este anuncio?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. El anuncio se eliminará permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              onClick={async (e) => {
                e.preventDefault()
                if (!deleteTarget) return
                setDeleting(true)
                try {
                  const res = await fetch(`/api/listings/${deleteTarget}`, { method: 'DELETE' })
                  if (res.ok) {
                    toast({ title: 'Anuncio eliminado' })
                    fetchListings()
                    fetchStats()
                  } else {
                    toast({ title: 'No se pudo eliminar', variant: 'destructive' })
                  }
                } catch {
                  toast({ title: 'Error de red', variant: 'destructive' })
                } finally {
                  setDeleting(false)
                  setDeleteTarget(null)
                }
              }}
              className="bg-red-600 hover:bg-red-700 text-white rounded-xl"
            >
              {deleting ? 'Eliminando...' : 'Eliminar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Toaster />
    </div>
  )
}

function NavButton({
  active,
  onClick,
  icon,
  label,
  badge,
}: {
  active: boolean
  onClick: () => void
  icon: React.ReactNode
  label: string
  badge?: number
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-current={active ? 'page' : undefined}
      className={`relative flex flex-col items-center gap-0.5 px-1.5 min-[360px]:px-2 sm:px-3 py-1.5 rounded-xl transition-colors min-w-0 ${
        active ? 'text-[#1a6b4a]' : 'text-[#0a3d2e]/50'
      }`}
    >
      <div className="relative shrink-0">
        {icon}
        {badge !== undefined && badge > 0 && (
          <span className="absolute -top-1.5 -right-2 bg-[#c2185b] text-white text-[10px] font-bold rounded-full h-4 min-w-4 px-1 flex items-center justify-center">
            {badge > 9 ? '9+' : badge}
          </span>
        )}
      </div>
      <span className="text-[10px] font-medium hidden min-[360px]:block">{label}</span>
    </button>
  )
}

function DesktopNavButton({
  active,
  onClick,
  icon,
  label,
  badge,
}: {
  active: boolean
  onClick: () => void
  icon: React.ReactNode
  label: string
  badge?: number
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative flex items-center gap-2 px-5 py-2 rounded-xl transition-colors text-sm font-medium ${
        active ? 'bg-[#0a3d2e]/8 text-[#0a3d2e]' : 'text-[#0a3d2e]/60 hover:bg-[#0a3d2e]/5 hover:text-[#0a3d2e]'
      }`}
    >
      {icon}
      {label}
      {badge !== undefined && badge > 0 && (
        <span className="bg-[#c2185b] text-white text-[10px] font-bold rounded-full h-4 min-w-4 px-1 flex items-center justify-center">
          {badge > 9 ? '9+' : badge}
        </span>
      )}
    </button>
  )
}
