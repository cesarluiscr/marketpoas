'use client'

import { useState, useEffect } from 'react'
import { Card } from '@/components/ui/card'
import {
  Eye, Heart, TrendingDown, Star, Package, CheckCircle2, PauseCircle, BarChart3,
} from 'lucide-react'
import { formatCRCFull, formatRelativeTime, CATEGORY_ICONS } from '@/lib/market'

export function StatsSubTab() {
  const [stats, setStats] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/me/stats')
      .then((r) => r.ok ? r.json() : null)
      .then((d) => { if (d) setStats(d) })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-20 rounded-2xl bg-[#0a3d2e]/5 animate-pulse" />
        ))}
      </div>
    )
  }
  if (!stats) return <div className="text-center text-[#0a3d2e]/60 py-8">No se pudieron cargar las estadísticas.</div>

  const maxViews = Math.max(1, ...(stats.listingsViews?.map((l: any) => l.views) ?? [1]))

  return (
    <div className="space-y-4">
      {/* Stats grid principales */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard icon={<Eye className="h-4 w-4" />} label="Vistas totales" value={stats.totalViews} color="forest" />
        <StatCard icon={<Heart className="h-4 w-4" />} label="Favoritos" value={stats.totalFavorites} color="strawberry" />
        <StatCard icon={<TrendingDown className="h-4 w-4" />} label="Ofertas recibidas" value={stats.totalOffers} color="gold" />
        <StatCard icon={<Star className="h-4 w-4" />} label="Reseñas" value={stats.totalReviews} sub={`${stats.avgRating.toFixed(1)}★`} color="gold" />
      </div>

      {/* Distribucion de anuncios */}
      <Card className="p-4 rounded-2xl border-[#0a3d2e]/8">
        <div className="text-sm font-semibold text-[#0a3d2e] mb-3 flex items-center gap-1.5">
          <Package className="h-4 w-4" /> Distribución de tus anuncios
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div className="text-center bg-[#1a6b4a]/10 rounded-xl p-2">
            <div className="text-xl font-bold text-[#1a6b4a]">{stats.activeListings}</div>
            <div className="text-[10px] text-[#1a6b4a]/70 uppercase">Activos</div>
          </div>
          <div className="text-center bg-[#d4a017]/10 rounded-xl p-2">
            <div className="text-xl font-bold text-[#d4a017]">{stats.soldListings}</div>
            <div className="text-[10px] text-[#d4a017]/70 uppercase">Vendidos</div>
          </div>
          <div className="text-center bg-[#0a3d2e]/10 rounded-xl p-2">
            <div className="text-xl font-bold text-[#0a3d2e]">{stats.pausedListings}</div>
            <div className="text-[10px] text-[#0a3d2e]/70 uppercase">Pausados</div>
          </div>
        </div>
      </Card>

      {/* Vistas por anuncio (grafico de barras simple) */}
      {stats.listingsViews && stats.listingsViews.length > 0 && (
        <Card className="p-4 rounded-2xl border-[#0a3d2e]/8">
          <div className="text-sm font-semibold text-[#0a3d2e] mb-3 flex items-center gap-1.5">
            <BarChart3 className="h-4 w-4" /> Vistas por anuncio (top 10)
          </div>
          <div className="space-y-2">
            {stats.listingsViews.map((l: any) => (
              <div key={l.id} className="flex items-center gap-2">
                <div className="text-xs text-[#0a3d2e]/70 truncate flex-1" title={l.title}>{l.title}</div>
                <div className="flex-1 max-w-[60%] h-4 bg-[#0a3d2e]/5 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#1a6b4a] to-[#0a3d2e] rounded-full"
                    style={{ width: `${(l.views / maxViews) * 100}%` }}
                  />
                </div>
                <div className="text-xs font-semibold text-[#0a3d2e] w-10 text-right">{l.views}</div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Ofertas por estado */}
      <Card className="p-4 rounded-2xl border-[#0a3d2e]/8">
        <div className="text-sm font-semibold text-[#0a3d2e] mb-3 flex items-center gap-1.5">
          <TrendingDown className="h-4 w-4" /> Ofertas recibidas
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div className="text-center bg-[#d4a017]/10 rounded-xl p-2">
            <div className="text-xl font-bold text-[#d4a017]">{stats.pendingOffers}</div>
            <div className="text-[10px] text-[#d4a017]/70 uppercase">Pendientes</div>
          </div>
          <div className="text-center bg-[#1a6b4a]/10 rounded-xl p-2">
            <div className="text-xl font-bold text-[#1a6b4a]">{stats.acceptedOffers}</div>
            <div className="text-[10px] text-[#1a6b4a]/70 uppercase">Aceptadas</div>
          </div>
          <div className="text-center bg-[#0a3d2e]/10 rounded-xl p-2">
            <div className="text-xl font-bold text-[#0a3d2e]">{stats.totalOffers - stats.pendingOffers - stats.acceptedOffers}</div>
            <div className="text-[10px] text-[#0a3d2e]/70 uppercase">Rechazadas</div>
          </div>
        </div>
      </Card>

      {/* Top 5 listings mas vistos */}
      {stats.topListings && stats.topListings.length > 0 && (
        <Card className="p-4 rounded-2xl border-[#0a3d2e]/8">
          <div className="text-sm font-semibold text-[#0a3d2e] mb-3 flex items-center gap-1.5">
            <Eye className="h-4 w-4" /> Anuncios más vistos
          </div>
          <div className="space-y-2">
            {stats.topListings.map((l: any, idx: number) => (
              <div key={l.id} className="flex items-center gap-2">
                <div className="text-[10px] font-bold text-[#0a3d2e]/40 w-4">#{idx + 1}</div>
                <div className="h-8 w-8 rounded-lg bg-[#fdf9ee] flex items-center justify-center text-base shrink-0 overflow-hidden">
                  {l.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={l.imageUrl} alt={l.title} className="w-full h-full object-cover" />
                  ) : (
                    <span aria-hidden="true">📦</span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold text-[#0a3d2e] truncate">{l.title}</div>
                  <div className="text-[10px] text-[#0a3d2e]/60">{formatCRCFull(l.price)}</div>
                </div>
                <div className="text-xs font-semibold text-[#1a6b4a] flex items-center gap-0.5">
                  <Eye className="h-3 w-3" aria-hidden="true" /> {l.views}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  )
}

function StatCard({ icon, label, value, sub, color }: { icon: React.ReactNode; label: string; value: number; sub?: string; color: 'forest' | 'gold' | 'strawberry' }) {
  const colors = {
    forest: 'bg-[#1a6b4a]/15 text-[#1a6b4a]',
    gold: 'bg-[#d4a017]/15 text-[#d4a017]',
    strawberry: 'bg-[#c2185b]/15 text-[#c2185b]',
  }
  return (
    <Card className="p-3 rounded-2xl border-[#0a3d2e]/8 flex flex-col items-center text-center gap-1">
      <div className={`h-9 w-9 rounded-xl ${colors[color]} flex items-center justify-center`}>
        {icon}
      </div>
      <div className="text-xl font-bold text-[#0a3d2e]">{value}</div>
      <div className="text-[10px] text-[#0a3d2e]/60 uppercase tracking-wide">{label}</div>
      {sub && <div className="text-[10px] text-[#1a6b4a] font-semibold">{sub}</div>}
    </Card>
  )
}
