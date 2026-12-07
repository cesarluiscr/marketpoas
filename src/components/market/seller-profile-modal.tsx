'use client'

import { useState, useEffect } from 'react'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { BadgeCheck, Mail, Phone, MapPin, Star, Eye, Clock } from 'lucide-react'
import { formatCRCFull, formatRelativeTime, CATEGORY_ICONS, type Listing } from '@/lib/market'

export function SellerProfileModal({
  open, onOpenChange, sellerId, onCardClick,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  sellerId: string | null
  onCardClick: (l: Listing) => void
}) {
  const [data, setData] = useState<any>(null)
  const [badges, setBadges] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!open || !sellerId) return
    setLoading(true)
    Promise.all([
      fetch(`/api/users/${sellerId}/profile`).then((r) => r.ok ? r.json() : null),
      fetch(`/api/users/${sellerId}/badges`).then((r) => r.ok ? r.json() : null),
    ])
      .then(([d, b]) => { if (d) setData(d); if (b) setBadges(b) })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [open, sellerId])

  if (!sellerId) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto rounded-3xl border-[#0a3d2e]/15" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle className="text-[#0a3d2e] text-lg">
            Perfil del vendedor
          </DialogTitle>
          <DialogDescription className="text-[#0a3d2e]/60 text-xs">
            Verifica sus credenciales y otros anuncios.
          </DialogDescription>
        </DialogHeader>
        {loading && !data ? (
          <div className="py-12 text-center text-[#0a3d2e]/60">Cargando perfil...</div>
        ) : data ? (
          <div className="space-y-4">
            {/* Header con avatar, nombre, badges */}
            <div className="flex items-start gap-3">
              <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-[#0a3d2e] to-[#1a6b4a] text-white flex items-center justify-center text-2xl font-bold shrink-0">
                {data.user.name?.charAt(0).toUpperCase() ?? 'V'}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-bold text-base text-[#0a3d2e]">{data.user.name}</div>
                <div className="text-xs text-[#0a3d2e]/60 flex items-center gap-1 mt-0.5">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  En MarketPoás desde {new Date(data.user.createdAt).toLocaleDateString('es-CR', { month: 'long', year: 'numeric' })}
                </div>
                <div className="flex flex-wrap gap-1 mt-2">
                  {data.user.emailVerified && (
                    <Badge className="bg-[#1a6b4a]/15 text-[#1a6b4a] border-0 text-[10px] font-semibold rounded-full">
                      <Mail className="h-3 w-3 mr-0.5" aria-hidden="true" /> Email
                    </Badge>
                  )}
                  {data.user.phoneVerified && (
                    <Badge className="bg-[#1a6b4a]/15 text-[#1a6b4a] border-0 text-[10px] font-semibold rounded-full">
                      <Phone className="h-3 w-3 mr-0.5" aria-hidden="true" /> Teléfono
                    </Badge>
                  )}
                  {data.user.kycVerified && (
                    <Badge className="bg-[#1a6b4a]/15 text-[#1a6b4a] border-0 text-[10px] font-semibold rounded-full">
                      <BadgeCheck className="h-3 w-3 mr-0.5" aria-hidden="true" /> Identidad
                    </Badge>
                  )}
                </div>

                {/* Nivel del vendedor (gamificacion) */}
                {badges?.level && (
                  <div className="mt-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold" style={{ backgroundColor: `${badges.level.color}15`, color: badges.level.color }}>
                    🏆 {badges.level.label} · {badges.level.points} pts
                  </div>
                )}

                {/* Badges de actividad */}
                {badges?.badges?.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {badges.badges.map((b: any, i: number) => (
                      <Badge key={i} className="border-0 text-[10px] font-semibold rounded-full" style={{ backgroundColor: `${b.color}15`, color: b.color }}>
                        ✓ {b.label}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-[#fdf9ee] rounded-xl p-2 text-center">
                <div className="text-lg font-bold text-[#0a3d2e]">{data.user.totalListings}</div>
                <div className="text-[10px] text-[#0a3d2e]/60 uppercase">Anuncios</div>
              </div>
              <div className="bg-[#fdf9ee] rounded-xl p-2 text-center">
                <div className="text-lg font-bold text-[#0a3d2e]">
                  {data.totalReviews > 0 ? data.avgRating.toFixed(1) + '★' : '—'}
                </div>
                <div className="text-[10px] text-[#0a3d2e]/60 uppercase">Reseñas ({data.totalReviews})</div>
              </div>
              <div className="bg-[#fdf9ee] rounded-xl p-2 text-center">
                <div className="text-lg font-bold text-[#0a3d2e]">{data.listings.length}</div>
                <div className="text-[10px] text-[#0a3d2e]/60 uppercase">Activos</div>
              </div>
            </div>

            {/* Otros anuncios del vendedor */}
            <div>
              <div className="text-sm font-semibold text-[#0a3d2e] mb-2">
                Otros anuncios ({data.listings.length})
              </div>
              {data.listings.length === 0 ? (
                <div className="text-xs text-[#0a3d2e]/60 py-4 text-center">
                  No tiene otros anuncios activos.
                </div>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {data.listings.map((l: any) => (
                    <button
                      key={l.id}
                      onClick={() => {
                        onOpenChange(false)
                        onCardClick(l as Listing)
                      }}
                      className="w-full flex items-center gap-2 p-2 rounded-xl hover:bg-[#0a3d2e]/5 transition-colors text-left"
                    >
                      <div className="h-12 w-12 rounded-lg bg-gradient-to-br from-[#fdf9ee] to-[#f5e8d0] flex items-center justify-center text-2xl shrink-0 overflow-hidden">
                        {l.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={l.imageUrl} alt={l.title} className="w-full h-full object-cover" />
                        ) : (
                          <span aria-hidden="true">{CATEGORY_ICONS[l.category] ?? '📦'}</span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold text-[#0a3d2e] truncate">{l.title}</div>
                        <div className="text-xs text-[#1a6b4a] font-bold">{formatCRCFull(l.price)}</div>
                        <div className="text-[10px] text-[#0a3d2e]/50 flex items-center gap-1 mt-0.5">
                          <MapPin className="h-2.5 w-2.5" aria-hidden="true" />
                          {l.location}
                        </div>
                      </div>
                      <div className="text-[10px] text-[#0a3d2e]/40 flex items-center gap-0.5">
                        <Eye className="h-2.5 w-2.5" aria-hidden="true" /> {l.views}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Reseñas recibidas */}
            {data.reviews.length > 0 && (
              <div>
                <div className="text-sm font-semibold text-[#0a3d2e] mb-2">
                  Reseñas ({data.totalReviews})
                </div>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {data.reviews.slice(0, 5).map((r: any) => (
                    <div key={r.id} className="bg-[#fdf9ee] rounded-xl p-2.5">
                      <div className="flex items-center justify-between">
                        <div className="text-xs font-semibold text-[#0a3d2e]">
                          {r.fromUser?.name || 'Vecino'}
                        </div>
                        <div className="flex items-center gap-0.5">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`h-3 w-3 ${i < r.rating ? 'fill-[#d4a017] text-[#d4a017]' : 'text-[#0a3d2e]/20'}`}
                              aria-hidden="true"
                            />
                          ))}
                        </div>
                      </div>
                      {r.comment && <div className="text-xs text-[#0a3d2e]/70 mt-1">{r.comment}</div>}
                      <div className="text-[10px] text-[#0a3d2e]/40 mt-1">{formatRelativeTime(r.createdAt)}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="py-12 text-center text-[#0a3d2e]/60">No se pudo cargar el perfil.</div>
        )}
      </DialogContent>
    </Dialog>
  )
}
