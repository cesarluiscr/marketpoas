'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog'
import { useToast } from '@/hooks/use-toast'
import { usePushNotifications } from '@/hooks/use-push-notifications'
import {
  MapPin, Trash2, CircleDot, CheckCircle2, PauseCircle,
  RefreshCw, Sparkles, TrendingDown, Eye, Heart, Bookmark,
  X, Search, KeyRound, EyeOff, Bell, BellOff, Mail, Phone, BadgeCheck,
  Pencil, BarChart3,
} from 'lucide-react'
import { EditListingModal } from './edit-listing-modal'
import { StatsSubTab } from './stats-subtab'
import { formatCRCFull, formatRelativeTime, CATEGORY_ICONS, type Listing } from '@/lib/market'

type Offer = {
  id: string
  amount: number
  message: string | null
  status: string
  createdAt: string
  fromUser: { id: string; name: string | null }
  listing: { id: string; title: string }
}

type SavedSearch = {
  id: string
  name: string
  search: string | null
  type: string | null
  category: string | null
  location: string | null
  minPrice: number | null
  maxPrice: number | null
  createdAt: string
}

type SubTab = 'listings' | 'favorites' | 'offers' | 'searches' | 'stats'

export default function MineTab({
  session, onDelete, onStatusChange, onLogin,
}: any) {
  const { toast } = useToast()
  const push = usePushNotifications(session)
  const [myListings, setMyListings] = useState<Listing[]>([])
  const [favoriteListings, setFavoriteListings] = useState<Listing[]>([])
  const [loading, setLoading] = useState(true)
  const [offers, setOffers] = useState<Offer[]>([])
  const [savedSearches, setSavedSearches] = useState<SavedSearch[]>([])
  const [subTab, setSubTab] = useState<SubTab>('listings')

  // Cambiar contraseña
  const [showChangePassword, setShowChangePassword] = useState(false)
  const [hasPassword, setHasPassword] = useState(true)
  const [cpCurrent, setCpCurrent] = useState('')
  const [cpNew, setCpNew] = useState('')
  const [cpNew2, setCpNew2] = useState('')
  const [showCpCurrent, setShowCpCurrent] = useState(false)
  const [showCpNew, setShowCpNew] = useState(false)
  const [cpSubmitting, setCpSubmitting] = useState(false)

  // Estado para evitar doble-submit en Renovar/Destacar/Eliminar
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  // Editar anuncio
  const [editingListing, setEditingListing] = useState<Listing | null>(null)

  const fetchPasswordStatus = async () => {
    if (!session) return
    try {
      const res = await fetch('/api/auth/change-password')
      if (res.ok) {
        const data = await res.json()
        setHasPassword(!!data.hasPassword)
      }
    } catch {}
  }

  useEffect(() => {
    fetchPasswordStatus()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user?.id])

  // Estado de verificaciones de email y telefono
  const [emailVerified, setEmailVerified] = useState<boolean | null>(null)
  const [phoneVerified, setPhoneVerified] = useState<boolean>(false)
  const [phone, setPhone] = useState<string>('')
  const [verifyEmailLoading, setVerifyEmailLoading] = useState(false)
  const [emailCodeInput, setEmailCodeInput] = useState('')
  const [emailCodeSent, setEmailCodeSent] = useState(false)
  const [emailDevCode, setEmailDevCode] = useState<string | null>(null)
  const [emailConfirmLoading, setEmailConfirmLoading] = useState(false)
  const [phoneInput, setPhoneInput] = useState('')
  const [phoneCodeInput, setPhoneCodeInput] = useState('')
  const [phoneCodeSent, setPhoneCodeSent] = useState(false)
  const [phoneDevCode, setPhoneDevCode] = useState<string | null>(null)
  const [phoneLoading, setPhoneLoading] = useState(false)
  const [phoneConfirmLoading, setPhoneConfirmLoading] = useState(false)

  const fetchVerifications = async () => {
    if (!session?.user) return
    try {
      // /api/me ya devuelve emailVerified y phoneVerified
      const meRes = await fetch('/api/me')
      if (meRes.ok) {
        const me = await meRes.json()
        setEmailVerified(!!me.user?.emailVerified)
        setPhoneVerified(!!me.user?.phoneVerified)
        setPhone(me.user?.phone || '')
      }
    } catch {}
  }

  useEffect(() => {
    fetchVerifications()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user?.id])

  const handleSendEmailCode = async () => {
    setVerifyEmailLoading(true)
    try {
      const res = await fetch('/api/email/verify', { method: 'POST' })
      const data = await res.json()
      if (!res.ok) {
        toast({ title: 'No se pudo enviar', description: data.error, variant: 'destructive' })
        return
      }
      setEmailCodeSent(true)
      if (data.devCode) {
        setEmailDevCode(data.devCode)
        toast({ title: 'Modo demo', description: `Tu código es: ${data.devCode}` })
      } else {
        toast({ title: 'Email enviado', description: 'Revisa tu bandeja de entrada' })
      }
    } catch {
      toast({ title: 'Error de red', variant: 'destructive' })
    } finally {
      setVerifyEmailLoading(false)
    }
  }

  const handleConfirmEmail = async () => {
    if (emailCodeInput.length !== 6) {
      toast({ title: 'Código inválido', variant: 'destructive' })
      return
    }
    setEmailConfirmLoading(true)
    try {
      const res = await fetch('/api/email/verify', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: emailCodeInput }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast({ title: 'No se pudo verificar', description: data.error, variant: 'destructive' })
        return
      }
      toast({ title: 'Email verificado ✅' })
      setEmailVerified(true)
      setEmailCodeInput('')
      setEmailCodeSent(false)
      setEmailDevCode(null)
    } catch {
      toast({ title: 'Error de red', variant: 'destructive' })
    } finally {
      setEmailConfirmLoading(false)
    }
  }

  const handleSendPhoneCode = async () => {
    if (!phoneInput || phoneInput.length < 8) {
      toast({ title: 'Número inválido', description: 'Escribe tu teléfono (mínimo 8 dígitos)', variant: 'destructive' })
      return
    }
    setPhoneLoading(true)
    try {
      const res = await fetch('/api/me/phone/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phoneInput }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast({ title: 'No se pudo enviar', description: data.error, variant: 'destructive' })
        return
      }
      setPhoneCodeSent(true)
      if (data.devCode) {
        setPhoneDevCode(data.devCode)
        toast({ title: 'Modo demo', description: `Tu código es: ${data.devCode}` })
      } else {
        toast({ title: 'SMS enviado' })
      }
    } catch {
      toast({ title: 'Error de red', variant: 'destructive' })
    } finally {
      setPhoneLoading(false)
    }
  }

  const handleConfirmPhone = async () => {
    if (phoneCodeInput.length !== 6) {
      toast({ title: 'Código inválido', variant: 'destructive' })
      return
    }
    setPhoneConfirmLoading(true)
    try {
      const res = await fetch('/api/me/phone/verify', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: phoneCodeInput }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast({ title: 'No se pudo verificar', description: data.error, variant: 'destructive' })
        return
      }
      toast({ title: 'Teléfono verificado ✅' })
      setPhoneVerified(true)
      setPhone(phoneInput)
      setPhoneCodeInput('')
      setPhoneCodeSent(false)
      setPhoneDevCode(null)
    } catch {
      toast({ title: 'Error de red', variant: 'destructive' })
    } finally {
      setPhoneConfirmLoading(false)
    }
  }

  const openChangePassword = () => {
    setCpCurrent('')
    setCpNew('')
    setCpNew2('')
    setShowCpCurrent(false)
    setShowCpNew(false)
    fetchPasswordStatus()
    setShowChangePassword(true)
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (cpNew.length < 6) {
      toast({ title: 'Contraseña muy corta', description: 'Debe tener mínimo 6 caracteres', variant: 'destructive' })
      return
    }
    if (cpNew !== cpNew2) {
      toast({ title: 'Las contraseñas no coinciden', description: 'Verifica ambas contraseñas', variant: 'destructive' })
      return
    }
    if (hasPassword && !cpCurrent) {
      toast({ title: 'Falta tu contraseña actual', description: 'Escribe tu contraseña actual para confirmar', variant: 'destructive' })
      return
    }
    setCpSubmitting(true)
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: cpCurrent, newPassword: cpNew }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast({ title: 'No se pudo cambiar', description: data.error, variant: 'destructive' })
        return
      }
      toast({ title: 'Contraseña actualizada', description: 'Úsala la próxima vez que inicies sesión' })
      setShowChangePassword(false)
      setHasPassword(true)
      setCpCurrent('')
      setCpNew('')
      setCpNew2('')
    } catch {
      toast({ title: 'Error de red', variant: 'destructive' })
    } finally {
      setCpSubmitting(false)
    }
  }

  const fetchMyListings = async () => {
    if (!session) {
      setMyListings([])
      return
    }
    setLoading(true)
    try {
      const res = await fetch('/api/me/listings')
      if (res.ok) {
        const data = await res.json()
        setMyListings(data.listings || [])
      }
    } catch {} finally { setLoading(false) }
  }

  const fetchFavorites = async () => {
    if (!session) return
    try {
      const res = await fetch('/api/favorites/list')
      if (res.ok) {
        const data = await res.json()
        setFavoriteListings(data.listings || [])
      }
    } catch {}
  }

  const fetchOffers = async () => {
    if (!session) return
    try {
      const res = await fetch('/api/offers')
      if (res.ok) {
        const data = await res.json()
        setOffers(data.offers || [])
      }
    } catch {}
  }

  const fetchSavedSearches = async () => {
    if (!session) return
    try {
      const res = await fetch('/api/saved-searches')
      if (res.ok) {
        const data = await res.json()
        setSavedSearches(data.searches || [])
      }
    } catch {}
  }

  useEffect(() => {
    fetchMyListings()
    fetchFavorites()
    fetchOffers()
    fetchSavedSearches()
  }, [session]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleRenew = async (id: string) => {
    if (actionLoading) return
    setActionLoading(`renew-${id}`)
    try {
      const res = await fetch(`/api/listings/${id}/renew`, { method: 'POST' })
      if (res.ok) {
        toast({ title: 'Anuncio renovado', description: 'Aparecerá primero en la lista' })
        fetchMyListings()
      } else {
        toast({ title: 'No se pudo renovar', variant: 'destructive' })
      }
    } catch {
      toast({ title: 'Error de red', variant: 'destructive' })
    } finally {
      setActionLoading(null)
    }
  }

  const handlePromote = async (id: string) => {
    if (actionLoading) return
    setActionLoading(`promote-${id}`)
    try {
      // Primero intentar Stripe (pagado)
      const stripeRes = await fetch('/api/stripe/create-promotion-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ listingId: id }),
      })
      if (stripeRes.ok) {
        const data = await stripeRes.json()
        if (data.url) {
          // Redirige a Stripe Checkout
          window.location.href = data.url
          return
        }
      }
      if (stripeRes.status === 503) {
        // Stripe no configurado: usar modo gratis (legacy)
        const res = await fetch(`/api/listings/${id}/promote`, { method: 'POST' })
        if (res.ok) {
          toast({ title: 'Anuncio destacado (gratis)', description: 'Aparecerá destacado por 7 días' })
          fetchMyListings()
        } else {
          const data = await res.json()
          toast({ title: 'No se pudo destacar', description: data.error, variant: 'destructive' })
        }
      } else {
        toast({ title: 'No se pudo iniciar el pago', variant: 'destructive' })
      }
    } catch {
      toast({ title: 'Error de red', variant: 'destructive' })
    } finally {
      setActionLoading(null)
    }
  }

  const handleOfferAction = async (offerId: string, status: string) => {
    try {
      const res = await fetch(`/api/offers/${offerId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      if (res.ok) {
        toast({ title: status === 'aceptada' ? 'Oferta aceptada' : 'Oferta rechazada' })
        fetchOffers()
      }
    } catch {}
  }

  const handleRemoveFavorite = async (listingId: string) => {
    try {
      const res = await fetch('/api/favorites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ listingId }),
      })
      if (res.ok) {
        toast({ title: 'Quitado de favoritos' })
        fetchFavorites()
      }
    } catch {}
  }

  const handleDeleteSearch = async (id: string) => {
    try {
      const res = await fetch(`/api/saved-searches/${id}`, { method: 'DELETE' })
      if (res.ok) {
        toast({ title: 'Búsqueda eliminada' })
        fetchSavedSearches()
      }
    } catch {}
  }

  if (!session) {
    return (
      <main className="flex-1 mx-auto max-w-6xl w-full px-4 py-12 text-center">
        <div className="text-6xl mb-4">📋</div>
        <h2 className="text-xl font-bold text-[#0a3d2e] mb-2">Inicia sesión para ver tus anuncios</h2>
        <p className="text-sm text-[#0a3d2e]/70 mb-4">Necesitas una cuenta para administrar lo que publicaste.</p>
        <Button onClick={onLogin} className="bg-gradient-to-br from-[#0a3d2e] to-[#1a6b4a] hover:from-[#062920] hover:to-[#0a3d2e] text-white rounded-xl">
          Entrar
        </Button>
      </main>
    )
  }

  const pendingOffers = offers.filter((o) => o.status === 'pendiente')
  const totalSubTabs = [
    { id: 'listings' as SubTab, label: 'Mis anuncios', count: myListings.length, icon: null },
    { id: 'favorites' as SubTab, label: 'Favoritos', count: favoriteListings.length, icon: <Heart className="h-3.5 w-3.5" /> },
    { id: 'offers' as SubTab, label: 'Ofertas', count: pendingOffers.length, icon: <TrendingDown className="h-3.5 w-3.5" /> },
    { id: 'searches' as SubTab, label: 'Búsquedas', count: savedSearches.length, icon: <Bookmark className="h-3.5 w-3.5" /> },
    { id: 'stats' as SubTab, label: 'Estadísticas', count: 0, icon: <BarChart3 className="h-3.5 w-3.5" /> },
  ]

  return (
    <main className="flex-1 mx-auto max-w-6xl w-full px-4 py-6">
      <div className="mb-4 flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-xl font-bold text-[#0a3d2e]">Mi cuenta</h2>
          <p className="text-sm text-[#0a3d2e]/60">Administra tus anuncios, favoritos, ofertas y búsquedas guardadas</p>
        </div>
        <div className="flex gap-2 shrink-0">
          {push.isSupported && (
            <Button
              variant="outline"
              onClick={async () => {
                if (push.isSubscribed) {
                  await push.unsubscribe()
                  toast({ title: 'Notificaciones desactivadas' })
                } else {
                  const ok = await push.subscribe()
                  if (ok) {
                    toast({ title: '¡Notificaciones activadas!', description: 'Te avisaremos de mensajes y ofertas' })
                  } else {
                    toast({ title: 'No se pudo activar', description: 'Revisa los permisos del navegador', variant: 'destructive' })
                  }
                }
              }}
              className="rounded-xl border-[#0a3d2e]/20 text-[#0a3d2e] hover:bg-[#0a3d2e]/5 gap-1.5"
              title={push.isSubscribed ? 'Desactivar notificaciones' : 'Activar notificaciones'}
            >
              {push.isSubscribed ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
              <span className="hidden sm:inline">{push.isSubscribed ? 'Notificaciones on' : 'Activar notif'}</span>
            </Button>
          )}
          <Button
            variant="outline"
            onClick={openChangePassword}
            className="rounded-xl border-[#0a3d2e]/20 text-[#0a3d2e] hover:bg-[#0a3d2e]/5 gap-1.5"
          >
            <KeyRound className="h-4 w-4" />
            <span className="hidden sm:inline">Cambiar contraseña</span>
          </Button>
        </div>
      </div>

      {/* Verificaciones de email y telefono */}
      {(emailVerified === false || !phoneVerified) && (
        <div className="mb-4 grid sm:grid-cols-2 gap-3">
          {/* Verificar email */}
          {emailVerified === false && (
            <Card className="p-3 border-amber-200 rounded-2xl bg-amber-50">
              <div className="flex items-start gap-2.5">
                <Mail className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm text-[#0a3d2e]">Verifica tu email</div>
                  <p className="text-xs text-[#0a3d2e]/70 mt-0.5">
                    Recibe un código por email y verifica tu cuenta para mayor confianza.
                  </p>
                  {!emailCodeSent ? (
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleSendEmailCode}
                      disabled={verifyEmailLoading}
                      className="mt-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white h-8 text-xs"
                    >
                      {verifyEmailLoading ? 'Enviando...' : 'Enviar código'}
                    </Button>
                  ) : (
                    <div className="mt-2 space-y-2">
                      <Input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={emailCodeInput}
                        onChange={(e) => setEmailCodeInput(e.target.value.replace(/\D/g, ''))}
                        placeholder="Código de 6 dígitos"
                        aria-label="Código de verificación de email"
                        className="rounded-xl border-amber-300 focus-visible:ring-amber-500 tracking-widest text-center"
                      />
                      {emailDevCode && (
                        <p className="text-[11px] text-amber-700 font-semibold">Código demo: {emailDevCode}</p>
                      )}
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          size="sm"
                          onClick={handleConfirmEmail}
                          disabled={emailConfirmLoading}
                          className="rounded-xl bg-[#1a6b4a] hover:bg-[#0a3d2e] text-white h-8 text-xs flex-1"
                        >
                          {emailConfirmLoading ? 'Verificando...' : 'Verificar'}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={handleSendEmailCode}
                          disabled={verifyEmailLoading}
                          className="rounded-xl border-amber-300 text-amber-700 h-8 text-xs"
                        >
                          Reenviar
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          )}

          {/* Verificar telefono */}
          {!phoneVerified && (
            <Card className="p-3 border-[#1a6b4a]/30 rounded-2xl bg-[#1a6b4a]/5">
              <div className="flex items-start gap-2.5">
                <Phone className="h-5 w-5 text-[#1a6b4a] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm text-[#0a3d2e]">Verifica tu teléfono</div>
                  <p className="text-xs text-[#0a3d2e]/70 mt-0.5">
                    Recibe un código por SMS y verifica tu teléfono.
                  </p>
                  {!phoneCodeSent ? (
                    <div className="mt-2 space-y-2">
                      <Input
                        type="tel"
                        value={phoneInput}
                        onChange={(e) => setPhoneInput(e.target.value)}
                        placeholder={phone || '8888-8888'}
                        aria-label="Número de teléfono"
                        className="rounded-xl border-[#1a6b4a]/30 focus-visible:ring-[#1a6b4a]"
                      />
                      <Button
                        type="button"
                        size="sm"
                        onClick={handleSendPhoneCode}
                        disabled={phoneLoading}
                        className="rounded-xl bg-[#1a6b4a] hover:bg-[#0a3d2e] text-white h-8 text-xs"
                      >
                        {phoneLoading ? 'Enviando...' : 'Enviar código SMS'}
                      </Button>
                    </div>
                  ) : (
                    <div className="mt-2 space-y-2">
                      <Input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={phoneCodeInput}
                        onChange={(e) => setPhoneCodeInput(e.target.value.replace(/\D/g, ''))}
                        placeholder="Código de 6 dígitos"
                        aria-label="Código de verificación SMS"
                        className="rounded-xl border-[#1a6b4a]/30 focus-visible:ring-[#1a6b4a] tracking-widest text-center"
                      />
                      {phoneDevCode && (
                        <p className="text-[11px] text-[#1a6b4a] font-semibold">Código demo: {phoneDevCode}</p>
                      )}
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          size="sm"
                          onClick={handleConfirmPhone}
                          disabled={phoneConfirmLoading}
                          className="rounded-xl bg-[#1a6b4a] hover:bg-[#0a3d2e] text-white h-8 text-xs flex-1"
                        >
                          {phoneConfirmLoading ? 'Verificando...' : 'Verificar'}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={handleSendPhoneCode}
                          disabled={phoneLoading}
                          className="rounded-xl border-[#1a6b4a]/30 text-[#1a6b4a] h-8 text-xs"
                        >
                          Reenviar
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </Card>
          )}

          {/* Badges de ya verificados */}
          {emailVerified && (
            <div className="flex items-center gap-2 text-xs text-[#1a6b4a] bg-[#1a6b4a]/10 rounded-xl px-3 py-2">
              <BadgeCheck className="h-4 w-4" aria-hidden="true" /> Email verificado
            </div>
          )}
          {phoneVerified && phone && (
            <div className="flex items-center gap-2 text-xs text-[#1a6b4a] bg-[#1a6b4a]/10 rounded-xl px-3 py-2">
              <BadgeCheck className="h-4 w-4" aria-hidden="true" /> Teléfono verificado ({phone})
            </div>
          )}
        </div>
      )}

      {/* Sub-tabs */}
      <div className="flex gap-1 mb-6 bg-[#0a3d2e]/5 rounded-xl p-1 overflow-x-auto no-scrollbar">
        {totalSubTabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`px-3 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-1.5 shrink-0 ${
              subTab === t.id
                ? 'bg-white text-[#0a3d2e] shadow-sm'
                : 'text-[#0a3d2e]/60 hover:text-[#0a3d2e]'
            }`}
          >
            {t.icon}
            {t.label}
            {t.count > 0 && (
              <span className={`text-[10px] font-bold rounded-full px-1.5 py-0.5 ${
                subTab === t.id ? 'bg-[#1a6b4a] text-white' : 'bg-[#0a3d2e]/10 text-[#0a3d2e]/70'
              }`}>
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Sub-tab: Mis anuncios */}
      {subTab === 'listings' && (
        <>
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (<Skeleton key={i} className="h-24 rounded-2xl" />))}
            </div>
          ) : myListings.length === 0 ? (
            <div className="text-center py-12 px-4">
              <div className="text-6xl mb-4">📭</div>
              <h3 className="text-lg font-semibold text-[#0a3d2e] mb-2">Todavía no publicas nada</h3>
              <p className="text-sm text-[#0a3d2e]/70 mb-4">¡Comparte lo que quieres vender o comprar en Poás!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {myListings.map((l: Listing) => (
                <Card key={l.id} className="p-3 border-[#0a3d2e]/10 rounded-2xl">
                  <div className="flex gap-3 items-start">
                    <div className="h-16 w-16 rounded-xl bg-gradient-to-br from-[#fdf9ee] to-[#f5e8d0] flex items-center justify-center text-2xl shrink-0 overflow-hidden">
                      {l.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={l.imageUrl} alt={l.title} loading="lazy" className="h-full w-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
                      ) : (
                        <span className="opacity-70">{CATEGORY_ICONS[l.category] ?? '📦'}</span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge className={`border-0 text-[10px] px-2 py-0.5 rounded-full ${l.type === 'venta' ? 'bg-[#1a6b4a] text-white' : 'bg-[#c2185b] text-white'}`}>
                          {l.type === 'venta' ? 'Vendo' : 'Compro'}
                        </Badge>
                        <Badge variant="outline" className="text-[10px] px-2 py-0.5 rounded-full capitalize">
                          {l.status === 'activo' && <CircleDot className="h-2.5 w-2.5 mr-0.5" />}
                          {l.status === 'vendido' && <CheckCircle2 className="h-2.5 w-2.5 mr-0.5" />}
                          {l.status === 'pausado' && <PauseCircle className="h-2.5 w-2.5 mr-0.5" />}
                          {l.status}
                        </Badge>
                        {l.promoted && l.promotedUntil && new Date(l.promotedUntil) > new Date() && (
                          <Badge className="bg-gradient-to-r from-[#d4a017] to-[#f0c75e] text-[#0a3d2e] border-0 text-[10px] px-2 py-0.5 rounded-full">
                            <Sparkles className="h-2.5 w-2.5 mr-0.5" /> Destacado
                          </Badge>
                        )}
                        {(l.views ?? 0) > 0 && (
                          <div className="flex items-center gap-1 text-[10px] text-[#0a3d2e]/50">
                            <Eye className="h-2.5 w-2.5" /> {l.views}
                          </div>
                        )}
                      </div>
                      <div className="font-semibold text-sm text-[#0a3d2e] line-clamp-1 mt-1">{l.title}</div>
                      <div className="text-sm text-[#0a3d2e]/70 font-semibold">{formatCRCFull(l.price)}</div>
                      <div className="text-[11px] text-[#0a3d2e]/50 mt-0.5">
                        <MapPin className="h-3 w-3 inline mr-0.5" />{l.location} · {formatRelativeTime(l.createdAt)}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-[#0a3d2e]/8">
                    <Select value={l.status} onValueChange={(v) => onStatusChange(l.id, v)}>
                      <SelectTrigger className="h-8 text-xs w-28 rounded-lg border-[#0a3d2e]/15">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="activo">Activo</SelectItem>
                        <SelectItem value="vendido">Vendido</SelectItem>
                        <SelectItem value="pausado">Pausado</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setEditingListing(l)}
                      className="border-[#1a6b4a]/30 text-[#1a6b4a] hover:bg-[#1a6b4a]/5 h-8 text-xs rounded-lg gap-1"
                      title="Editar anuncio"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Editar
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleRenew(l.id)}
                      disabled={actionLoading === `renew-${l.id}`}
                      className="border-[#0a3d2e]/15 text-[#0a3d2e] hover:bg-[#0a3d2e]/5 h-8 text-xs rounded-lg"
                      title="Mover al principio de la lista"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 mr-1 ${actionLoading === `renew-${l.id}` ? 'animate-spin' : ''}`} /> Renovar
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePromote(l.id)}
                      disabled={actionLoading === `promote-${l.id}`}
                      className="border-[#d4a017]/40 text-[#0a3d2e] hover:bg-[#d4a017]/10 h-8 text-xs rounded-lg"
                      title="Destacar por 7 días"
                    >
                      <Sparkles className={`h-3.5 w-3.5 mr-1 ${actionLoading === `promote-${l.id}` ? 'animate-spin' : ''}`} /> Destacar
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onDelete(l.id)}
                      disabled={actionLoading === `delete-${l.id}`}
                      className="text-red-600 hover:text-red-700 hover:bg-red-50 h-8 text-xs ml-auto"
                    >
                      <Trash2 className="h-3.5 w-3.5 mr-1" /> Eliminar
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      {/* Sub-tab: Favoritos */}
      {subTab === 'favorites' && (
        <>
          {favoriteListings.length === 0 ? (
            <div className="text-center py-12 px-4">
              <div className="text-6xl mb-4">💔</div>
              <h3 className="text-lg font-semibold text-[#0a3d2e] mb-2">Sin favoritos</h3>
              <p className="text-sm text-[#0a3d2e]/70 mb-4">
                Toca el corazón ❤️ en cualquier anuncio para guardarlo aquí.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {favoriteListings.map((l: Listing) => (
                <Card key={l.id} className="group overflow-hidden border-[#0a3d2e]/10 p-0 gap-0 rounded-2xl bg-white relative">
                  <div className="aspect-square bg-gradient-to-br from-[#fdf9ee] to-[#f5e8d0] relative overflow-hidden">
                    <div className="absolute inset-0 flex items-center justify-center text-5xl">
                      <span className="opacity-70">{CATEGORY_ICONS[l.category] ?? '📦'}</span>
                    </div>
                    {l.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={l.imageUrl} alt={l.title} loading="lazy" className="relative w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
                    ) : null}
                    <button
                      onClick={() => handleRemoveFavorite(l.id)}
                      className="absolute top-2.5 right-2.5 h-8 w-8 rounded-full bg-white/90 backdrop-blur flex items-center justify-center shadow-sm hover:bg-white transition-colors"
                      aria-label="Quitar de favoritos"
                    >
                      <Heart className="h-4 w-4 fill-[#c2185b] text-[#c2185b]" />
                    </button>
                  </div>
                  <div className="p-3 space-y-1.5">
                    <div className="font-semibold text-sm text-[#0a3d2e] line-clamp-2 leading-snug min-h-[2.5rem]">{l.title}</div>
                    <div className="text-lg font-bold bg-gradient-to-r from-[#0a3d2e] to-[#1a6b4a] bg-clip-text text-transparent">
                      {formatCRCFull(l.price)}
                    </div>
                    <div className="flex items-center gap-1 text-[11px] text-[#0a3d2e]/55">
                      <MapPin className="h-3 w-3 shrink-0 text-[#c2185b]/70" />
                      <span className="truncate">{l.location}</span>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      {/* Sub-tab: Ofertas */}
      {subTab === 'offers' && (
        <>
          {pendingOffers.length === 0 ? (
            <div className="text-center py-12 px-4">
              <div className="text-6xl mb-4">🤝</div>
              <h3 className="text-lg font-semibold text-[#0a3d2e] mb-2">Sin ofertas pendientes</h3>
              <p className="text-sm text-[#0a3d2e]/70 mb-4">
                Cuando alguien haga una oferta en tus anuncios, aparecerá aquí para que la aceptes o rechaces.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {pendingOffers.map((o) => (
                <Card key={o.id} className="p-4 border-[#d4a017]/40 rounded-2xl bg-gradient-to-br from-[#fdf9ee] to-[#fffaeb]">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="h-8 w-8 rounded-xl bg-[#d4a017]/15 flex items-center justify-center">
                      <TrendingDown className="h-4 w-4 text-[#d4a017]" />
                    </div>
                    <div className="font-bold text-[#0a3d2e]">{o.fromUser.name}</div>
                    <div className="text-[10px] text-[#0a3d2e]/50 ml-auto">{formatRelativeTime(o.createdAt)}</div>
                  </div>
                  <div className="text-xs text-[#0a3d2e]/70 mb-2">
                    <span className="font-medium">{o.listing.title}</span>
                  </div>
                  <div className="flex items-center gap-3 mb-3">
                    <div className="text-2xl font-bold text-[#c2185b]">
                      ₡{o.amount.toLocaleString('es-CR')}
                    </div>
                    {o.message && (
                      <div className="text-xs text-[#0a3d2e]/60 italic flex-1">&quot;{o.message}&quot;</div>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => handleOfferAction(o.id, 'aceptada')}
                      className="bg-[#1a6b4a] hover:bg-[#0a3d2e] text-white rounded-lg h-9 text-xs"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Aceptar
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleOfferAction(o.id, 'rechazada')}
                      className="border-[#0a3d2e]/15 text-[#0a3d2e] hover:bg-[#0a3d2e]/5 rounded-lg h-9 text-xs"
                    >
                      <X className="h-3.5 w-3.5 mr-1" /> Rechazar
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      {/* Sub-tab: Búsquedas guardadas */}
      {subTab === 'searches' && (
        <>
          {savedSearches.length === 0 ? (
            <div className="text-center py-12 px-4">
              <div className="text-6xl mb-4">🔖</div>
              <h3 className="text-lg font-semibold text-[#0a3d2e] mb-2">Sin búsquedas guardadas</h3>
              <p className="text-sm text-[#0a3d2e]/70 mb-4">
                Las búsquedas guardadas te permiten recibir notificaciones cuando aparezca lo que estás buscando.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {savedSearches.map((s) => (
                <Card key={s.id} className="p-3 border-[#0a3d2e]/10 rounded-2xl flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-[#1a6b4a]/10 flex items-center justify-center shrink-0">
                    <Search className="h-5 w-5 text-[#1a6b4a]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm text-[#0a3d2e]">{s.name}</div>
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {s.search && <Badge variant="outline" className="text-[10px] px-2 py-0.5 rounded-full">🔍 {s.search}</Badge>}
                      {s.type && <Badge variant="outline" className="text-[10px] px-2 py-0.5 rounded-full">{s.type === 'venta' ? 'Vender' : 'Comprar'}</Badge>}
                      {s.category && <Badge variant="outline" className="text-[10px] px-2 py-0.5 rounded-full">{CATEGORY_ICONS[s.category] ?? '📦'} {s.category}</Badge>}
                      {s.location && <Badge variant="outline" className="text-[10px] px-2 py-0.5 rounded-full"><MapPin className="h-2.5 w-2.5 mr-0.5" />{s.location}</Badge>}
                      {(s.minPrice || s.maxPrice) && (
                        <Badge variant="outline" className="text-[10px] px-2 py-0.5 rounded-full">
                          {s.minPrice ? `₡${s.minPrice.toLocaleString('es-CR')}` : '₡0'} - {s.maxPrice ? `₡${s.maxPrice.toLocaleString('es-CR')}` : '∞'}
                        </Badge>
                      )}
                    </div>
                    <div className="text-[10px] text-[#0a3d2e]/50 mt-1">Guardada {formatRelativeTime(s.createdAt)}</div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteSearch(s.id)}
                    className="text-red-600 hover:text-red-700 hover:bg-red-50 h-8 text-xs shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      {/* Sub-tab: Estadisticas */}
      {subTab === 'stats' && <StatsSubTab />}

      {/* Diálogo: cambiar contraseña */}
      <Dialog open={showChangePassword} onOpenChange={setShowChangePassword}>
        <DialogContent className="max-w-sm rounded-3xl border-[#0a3d2e]/15" aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle className="text-[#0a3d2e] flex items-center gap-2 text-xl">
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#0a3d2e] to-[#1a6b4a] flex items-center justify-center">
                <KeyRound className="h-5 w-5 text-white" />
              </div>
              Cambiar contraseña
            </DialogTitle>
            <DialogDescription className="text-[#0a3d2e]/70">
              {hasPassword
                ? 'Confirma tu contraseña actual y define una nueva.'
                : 'Tu cuenta todavía no tenía contraseña. Define una ahora para protegerla.'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleChangePassword} className="space-y-3">
            {hasPassword && (
              <div>
                <Label htmlFor="cpCurrent" className="text-sm font-medium text-[#0a3d2e]">Contraseña actual</Label>
                <div className="relative mt-1">
                  <Input
                    id="cpCurrent"
                    type={showCpCurrent ? 'text' : 'password'}
                    value={cpCurrent}
                    onChange={(e) => setCpCurrent(e.target.value)}
                    placeholder="Tu contraseña actual"
                    required
                    className="rounded-xl border-[#0a3d2e]/15 focus-visible:ring-[#1a6b4a] pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCpCurrent(!showCpCurrent)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#0a3d2e]/50 hover:text-[#0a3d2e]"
                    tabIndex={-1}
                    aria-label={showCpCurrent ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  >
                    {showCpCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            )}
            <div>
              <Label htmlFor="cpNew" className="text-sm font-medium text-[#0a3d2e]">Nueva contraseña</Label>
              <div className="relative mt-1">
                <Input
                  id="cpNew"
                  type={showCpNew ? 'text' : 'password'}
                  value={cpNew}
                  onChange={(e) => setCpNew(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  required
                  minLength={6}
                  className="rounded-xl border-[#0a3d2e]/15 focus-visible:ring-[#1a6b4a] pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowCpNew(!showCpNew)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#0a3d2e]/50 hover:text-[#0a3d2e]"
                  tabIndex={-1}
                  aria-label={showCpNew ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {showCpNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div>
              <Label htmlFor="cpNew2" className="text-sm font-medium text-[#0a3d2e]">Confirmar nueva contraseña</Label>
              <Input
                id="cpNew2"
                type="password"
                value={cpNew2}
                onChange={(e) => setCpNew2(e.target.value)}
                placeholder="Repite la nueva contraseña"
                required
                minLength={6}
                className="mt-1 rounded-xl border-[#0a3d2e]/15 focus-visible:ring-[#1a6b4a]"
              />
            </div>
            <DialogFooter>
              <Button
                type="submit"
                disabled={cpSubmitting}
                className="w-full bg-gradient-to-br from-[#0a3d2e] to-[#1a6b4a] hover:from-[#062920] hover:to-[#0a3d2e] text-white rounded-xl shadow-volcano"
              >
                {cpSubmitting ? 'Guardando...' : 'Guardar nueva contraseña'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal editar anuncio */}
      <EditListingModal
        open={!!editingListing}
        onOpenChange={(v) => !v && setEditingListing(null)}
        listing={editingListing}
        onSaved={fetchMyListings}
      />
    </main>
  )
}
