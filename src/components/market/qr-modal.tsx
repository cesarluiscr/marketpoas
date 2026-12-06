'use client'

import { useState, useEffect } from 'react'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { QrCode, Download } from 'lucide-react'

export function QRModal({ open, onOpenChange, url, title }: {
  open: boolean
  onOpenChange: (v: boolean) => void
  url: string
  title: string
}) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('')

  useEffect(() => {
    if (!open || !url) return
    // Generar QR con la libreria qrcode
    import('qrcode').then((QR) => {
      QR.toDataURL(url, {
        width: 300,
        margin: 2,
        color: { dark: '#0a3d2e', light: '#ffffff' },
      }).then(setQrDataUrl).catch(() => {})
    })
  }, [open, url])

  const handleDownload = () => {
    if (!qrDataUrl) return
    const a = document.createElement('a')
    a.href = qrDataUrl
    a.download = `marketpoas-qr-${title.slice(0, 20).replace(/[^a-zA-Z0-9]/g, '')}.png`
    a.click()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xs rounded-3xl border-[#0a3d2e]/15" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle className="text-[#0a3d2e] flex items-center gap-2 text-base">
            <QrCode className="h-4 w-4" /> Código QR del anuncio
          </DialogTitle>
          <DialogDescription className="text-xs text-[#0a3d2e]/60">
            Escanea para ver el anuncio. Descarga e imprímelo para carteles físicos.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-center gap-4 py-2">
          {qrDataUrl ? (
            <div className="rounded-2xl overflow-hidden border-2 border-[#0a3d2e]/10 p-2 bg-white">
              <img src={qrDataUrl} alt="QR del anuncio" className="w-48 h-48" />
            </div>
          ) : (
            <div className="w-48 h-48 bg-[#0a3d2e]/5 rounded-2xl animate-pulse" />
          )}
          <div className="text-xs text-[#0a3d2e]/60 text-center break-all max-w-[200px]">
            {url}
          </div>
          <Button
            onClick={handleDownload}
            disabled={!qrDataUrl}
            className="w-full bg-gradient-to-br from-[#0a3d2e] to-[#1a6b4a] hover:from-[#062920] hover:to-[#0a3d2e] text-white rounded-xl gap-1.5"
          >
            <Download className="h-4 w-4" /> Descargar QR
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
