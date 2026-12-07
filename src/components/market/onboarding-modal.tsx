'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog'
import { Sparkles, MapPin, MessageSquare, ShoppingBag, ChevronRight, Check } from 'lucide-react'

const STORAGE_KEY = 'marketpoas-onboarding-completed'

const steps = [
  {
    icon: <ShoppingBag className="h-10 w-10" />,
    title: 'Compra y vende en Poás',
    description: 'Publica anuncios de lo que quieres vender o comprar. Sube hasta 5 fotos, pon tu precio y contacta por WhatsApp con otros vecinos del cantón.',
    color: '#1a6b4a',
    bg: 'from-[#1a6b4a]/15 to-[#0a3d2e]/10',
  },
  {
    icon: <MapPin className="h-10 w-10" />,
    title: 'Explora el mapa del cantón',
    description: 'Ve todos los anuncios geolocalizados por distrito: San Pedro, San Juan, San Rafael, Sabana Redonda. Filtra por categoría y encuentra lo que buscas cerca de ti.',
    color: '#d4a017',
    bg: 'from-[#d4a017]/15 to-[#f0c75e]/10',
  },
  {
    icon: <MessageSquare className="h-10 w-10" />,
    title: 'Chatea con seguridad',
    description: 'Conversa con el vendedor por el chat de la app. Verifica su identidad con el KYC, revisa sus reseñas y califícalo después de comprar. Tu seguridad primero.',
    color: '#c2185b',
    bg: 'from-[#c2185b]/15 to-[#9c1247]/10',
  },
]

export function OnboardingModal({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [step, setStep] = useState(0)

  useEffect(() => {
    if (open) setStep(0)
  }, [open])

  const handleFinish = () => {
    try { localStorage.setItem(STORAGE_KEY, '1') } catch {}
    onOpenChange(false)
  }

  const current = steps[step]
  const isLast = step === steps.length - 1

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-sm rounded-3xl border-[#0a3d2e]/15"
        style={{ backgroundColor: '#ffffff', color: '#0a3d2e' }}
        aria-describedby={undefined}
      >
        {/* Indicador de progreso */}
        <div className="flex gap-1.5 justify-center pt-1">
          {steps.map((_, i) => (
            <div
              key={i}
              className={`h-1.5 rounded-full transition-all ${i === step ? 'w-8 bg-[#1a6b4a]' : i < step ? 'w-4 bg-[#1a6b4a]/40' : 'w-4 bg-[#0a3d2e]/15'}`}
            />
          ))}
        </div>

        {/* Contenido del paso */}
        <div className="text-center py-4">
          <div className={`mx-auto h-20 w-20 rounded-3xl bg-gradient-to-br ${current.bg} flex items-center justify-center mb-4`} style={{ color: current.color }}>
            {current.icon}
          </div>
          <DialogTitle className="text-xl font-bold text-[#0a3d2e] mb-2">
            {current.title}
          </DialogTitle>
          <DialogDescription className="text-sm text-[#0a3d2e]/70 leading-relaxed">
            {current.description}
          </DialogDescription>
        </div>

        {/* Botones */}
        <div className="flex items-center gap-2">
          {step > 0 && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => setStep(step - 1)}
              className="text-[#0a3d2e]/60 hover:text-[#0a3d2e] hover:bg-[#0a3d2e]/5 rounded-xl"
            >
              Atrás
            </Button>
          )}
          <Button
            type="button"
            onClick={() => isLast ? handleFinish() : setStep(step + 1)}
            className="flex-1 bg-gradient-to-br from-[#0a3d2e] to-[#1a6b4a] hover:from-[#062920] hover:to-[#0a3d2e] text-white rounded-xl shadow-volcano gap-1.5"
          >
            {isLast ? (
              <>
                <Check className="h-4 w-4" /> ¡Empezar a usar!
              </>
            ) : (
              <>
                Siguiente <ChevronRight className="h-4 w-4" />
              </>
            )}
          </Button>
        </div>

        {/* Saltar */}
        {!isLast && (
          <button
            type="button"
            onClick={handleFinish}
            className="w-full text-center text-xs text-[#0a3d2e]/40 hover:text-[#0a3d2e]/60 pt-1"
          >
            Saltar tutorial
          </button>
        )}
      </DialogContent>
    </Dialog>
  )
}

// Hook para saber si el onboarding ya se completo
export function useOnboarding() {
  const [showOnboarding, setShowOnboarding] = useState(false)

  useEffect(() => {
    try {
      const completed = localStorage.getItem(STORAGE_KEY)
      if (!completed) {
        // Mostrar despues de 1.5s para no interrumpir la carga inicial
        const t = setTimeout(() => setShowOnboarding(true), 1500)
        return () => clearTimeout(t)
      }
    } catch {}
  }, [])

  return { showOnboarding, setShowOnboarding }
}
