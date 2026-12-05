'use client'

import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#fdf9ee] px-4">
      <div className="text-center max-w-md">
        <div className="text-8xl mb-4" aria-hidden="true">🌋</div>
        <h1 className="text-6xl font-bold text-[#0a3d2e] mb-2">404</h1>
        <h2 className="text-xl font-semibold text-[#0a3d2e]/70 mb-4">
          Esta página no existe en el cantón
        </h2>
        <p className="text-sm text-[#0a3d2e]/60 mb-8">
          Puede que el anuncio fue eliminado o el enlace es incorrecto.
          Vuelve al inicio para seguir comprando y vendiendo en Poás.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 bg-gradient-to-br from-[#0a3d2e] to-[#1a6b4a] hover:from-[#062920] hover:to-[#0a3d2e] text-white font-semibold px-6 py-3 rounded-xl shadow-volcano transition-all hover:-translate-y-0.5"
        >
          ← Volver al inicio
        </Link>
      </div>
    </div>
  )
}
