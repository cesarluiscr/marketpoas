'use client'

import { Button } from '@/components/ui/button'
import { UserPlus, Share2 } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'

export function InviteFriends({ session, className = '' }: { session: any; className?: string }) {
  const { toast } = useToast()

  const handleInvite = async () => {
    const refUrl = `${window.location.origin}/?ref=${session?.user?.id || ''}`
    const text = `¡Únete a MarketPoás! El marketplace del cantón de Poás. Compra y vende entre vecinos. ${refUrl}`

    if (navigator.share) {
      try {
        await navigator.share({ title: 'MarketPoás 🌋', text, url: refUrl })
      } catch {}
    } else {
      navigator.clipboard.writeText(text)
      toast({ title: 'Link copiado', description: 'Compártelo con tus amigos de Poás' })
    }
  }

  return (
    <Button
      variant="outline"
      onClick={handleInvite}
      className={`border-[#1a6b4a]/30 text-[#1a6b4a] hover:bg-[#1a6b4a]/5 rounded-xl gap-1.5 ${className}`}
    >
      <UserPlus className="h-4 w-4" />
      <span className="hidden sm:inline">Invitar amigos</span>
      <span className="sm:hidden">Invitar</span>
    </Button>
  )
}
