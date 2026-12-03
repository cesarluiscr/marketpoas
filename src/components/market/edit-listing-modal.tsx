'use client'

import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog'
import { Camera, X, Pencil } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { CATEGORIES, LOCATIONS, CATEGORY_ICONS } from '@/lib/market'
import type { Listing } from '@/lib/market'

export function EditListingModal({
  open, onOpenChange, listing, onSaved,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  listing: Listing | null
  onSaved: () => void
}) {
  const { toast } = useToast()
  const [submitting, setSubmitting] = useState(false)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [form, setForm] = useState({
    title: '',
    description: '',
    price: '',
    category: 'Alimentos',
    location: 'San Pedro',
    contactName: '',
    contactPhone: '',
    contactWhatsapp: '',
    images: [] as string[],
  })

  // Cargar datos del listing cuando se abre
  useEffect(() => {
    if (open && listing) {
      setForm({
        title: listing.title || '',
        description: listing.description || '',
        price: String(listing.price ?? ''),
        category: listing.category || 'Alimentos',
        location: listing.location || 'San Pedro',
        contactName: listing.contactName || '',
        contactPhone: listing.contactPhone || '',
        contactWhatsapp: listing.contactWhatsapp || '',
        images: (listing as any).images ?? (listing.imageUrl ? [listing.imageUrl] : []),
      })
    }
  }, [open, listing?.id])

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return
    const remaining = 5 - form.images.length
    if (remaining <= 0) {
      toast({ title: 'Máximo 5 fotos', variant: 'destructive' })
      return
    }
    const toUpload = Array.from(files).slice(0, remaining)
    setUploadingPhoto(true)
    try {
      const uploads = await Promise.all(
        toUpload.map(async (file) => {
          const fd = new FormData()
          fd.append('file', file)
          const res = await fetch('/api/upload', { method: 'POST', body: fd })
          const data = await res.json()
          if (res.ok) return data.url as string
          throw new Error(data.error || 'Error')
        })
      )
      setForm((prev) => ({ ...prev, images: [...prev.images, ...uploads] }))
      toast({ title: `${uploads.length} foto(s) subida(s)` })
    } catch (err: any) {
      toast({ title: 'Error al subir', description: err?.message, variant: 'destructive' })
    } finally {
      setUploadingPhoto(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const removeImage = (idx: number) => {
    setForm((prev) => ({ ...prev, images: prev.images.filter((_, i) => i !== idx) }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!listing) return
    if (form.title.trim().length < 3) {
      toast({ title: 'Título muy corto', variant: 'destructive' })
      return
    }
    if (form.description.trim().length < 10) {
      toast({ title: 'Descripción muy corta', variant: 'destructive' })
      return
    }
    if (!form.price || Number.isNaN(Number(form.price))) {
      toast({ title: 'Precio inválido', variant: 'destructive' })
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch(`/api/listings/${listing.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: form.title,
          description: form.description,
          price: Number(form.price),
          category: form.category,
          location: form.location,
          contactName: form.contactName,
          contactPhone: form.contactPhone,
          contactWhatsapp: form.contactWhatsapp,
          images: form.images,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast({ title: 'No se pudo editar', description: data.error, variant: 'destructive' })
        return
      }
      toast({ title: 'Anuncio editado ✅' })
      onOpenChange(false)
      onSaved()
    } catch {
      toast({ title: 'Error de red', variant: 'destructive' })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto rounded-3xl border-[#0a3d2e]/15" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base text-[#0a3d2e]">
            <Pencil className="h-4 w-4" aria-hidden="true" /> Editar anuncio
          </DialogTitle>
          <DialogDescription className="text-xs text-[#0a3d2e]/60">
            Edita los campos que quieras cambiar y guarda.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <Label htmlFor="edit-title" className="text-sm font-medium text-[#0a3d2e]">Título</Label>
            <Input
              id="edit-title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
              maxLength={80}
              className="mt-1 rounded-xl border-[#0a3d2e]/15 focus-visible:ring-[#1a6b4a]"
            />
          </div>
          <div>
            <Label htmlFor="edit-desc" className="text-sm font-medium text-[#0a3d2e]">Descripción</Label>
            <Textarea
              id="edit-desc"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              required
              rows={3}
              maxLength={1000}
              className="mt-1 resize-none rounded-xl border-[#0a3d2e]/15 focus-visible:ring-[#1a6b4a]"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label htmlFor="edit-price" className="text-sm font-medium text-[#0a3d2e]">Precio (₡)</Label>
              <Input
                id="edit-price"
                type="number"
                min="0"
                step="100"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                required
                className="mt-1 rounded-xl border-[#0a3d2e]/15 focus-visible:ring-[#1a6b4a]"
              />
            </div>
            <div>
              <Label htmlFor="edit-cat" className="text-sm font-medium text-[#0a3d2e]">Categoría</Label>
              <select
                id="edit-cat"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="mt-1 w-full h-10 px-3 rounded-xl border border-[#0a3d2e]/15 bg-white text-sm focus:ring-[#1a6b4a] focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{CATEGORY_ICONS[c]} {c}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <Label htmlFor="edit-loc" className="text-sm font-medium text-[#0a3d2e]">Distrito</Label>
            <select
              id="edit-loc"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              className="mt-1 w-full h-10 px-3 rounded-xl border border-[#0a3d2e]/15 bg-white text-sm focus:ring-[#1a6b4a] focus:outline-none"
            >
              {LOCATIONS.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
          </div>
          {/* Galeria de fotos */}
          <div>
            <Label htmlFor="edit-photo-upload" className="text-sm font-medium flex items-center gap-1 text-[#0a3d2e] mb-1">
              <Camera className="h-3.5 w-3.5" /> Fotos ({form.images.length}/5)
            </Label>
            <input
              type="file"
              accept="image/*"
              multiple
              ref={(el) => { fileInputRef.current = el }}
              onChange={handleFileUpload}
              className="hidden"
              id="edit-photo-upload"
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingPhoto || form.images.length >= 5}
              className="w-full border-[#0a3d2e]/15 text-[#0a3d2e] hover:bg-[#0a3d2e]/5 rounded-xl h-10 text-sm"
            >
              {uploadingPhoto ? 'Subiendo...' : form.images.length === 0 ? 'Tomar o subir fotos' : 'Agregar más fotos'}
            </Button>
            {form.images.length > 0 && (
              <div className="grid grid-cols-5 gap-2 mt-2">
                {form.images.map((img, idx) => (
                  <div key={idx} className="relative aspect-square rounded-lg overflow-hidden border border-[#0a3d2e]/10">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img} alt={`Foto ${idx + 1}`} className="w-full h-full object-cover" />
                    {idx === 0 && (
                      <span className="absolute top-0.5 left-0.5 bg-[#1a6b4a] text-white text-[8px] font-bold px-1 py-0.5 rounded">Portada</span>
                    )}
                    <button
                      type="button"
                      onClick={() => removeImage(idx)}
                      className="absolute top-0.5 right-0.5 h-5 w-5 rounded-full bg-white/90 text-red-600 flex items-center justify-center"
                      aria-label={`Quitar foto ${idx + 1}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
          {/* Contacto */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label htmlFor="edit-cn" className="text-sm font-medium text-[#0a3d2e]">Contacto</Label>
              <Input
                id="edit-cn"
                value={form.contactName}
                onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                className="mt-1 rounded-xl border-[#0a3d2e]/15 focus-visible:ring-[#1a6b4a]"
              />
            </div>
            <div>
              <Label htmlFor="edit-cp" className="text-sm font-medium text-[#0a3d2e]">Teléfono</Label>
              <Input
                id="edit-cp"
                value={form.contactPhone}
                onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                className="mt-1 rounded-xl border-[#0a3d2e]/15 focus-visible:ring-[#1a6b4a]"
              />
            </div>
          </div>
          <Button
            type="submit"
            disabled={submitting}
            className="w-full bg-gradient-to-br from-[#0a3d2e] to-[#1a6b4a] hover:from-[#062920] hover:to-[#0a3d2e] text-white rounded-xl shadow-volcano"
          >
            {submitting ? 'Guardando...' : 'Guardar cambios'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
