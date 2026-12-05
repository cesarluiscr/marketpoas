'use client'

// Ilustracion SVG del volcan Poas para empty states.
// Tamaño configurable, color del volcan y humo animado.
export function VolcanoIllustration({ size = 120, className = '' }: { size?: number; className?: string }) {
  return (
    <div className={`relative ${className}`} style={{ width: size, height: size }} aria-hidden="true">
      <svg viewBox="0 0 120 120" className="w-full h-full">
        {/* Sol */}
        <circle cx="90" cy="25" r="8" fill="#d4a017" opacity="0.8" />
        <circle cx="90" cy="25" r="12" fill="#d4a017" opacity="0.2" />

        {/* Montanas fondo */}
        <path d="M0 95 L25 65 L45 80 L120 95 Z" fill="#0a3d2e" opacity="0.15" />

        {/* Volcan principal */}
        <path d="M20 95 L55 35 L90 95 Z" fill="#0a3d2e" opacity="0.85" />
        <path d="M30 95 L55 50 L80 95 Z" fill="#1a6b4a" opacity="0.7" />

        {/* Cumbre con nieve */}
        <path d="M48 40 L55 35 L62 40 L58 44 L55 41 L52 44 Z" fill="#fdf9ee" opacity="0.9" />

        {/* Humo (animado con CSS) */}
        <ellipse cx="55" cy="28" rx="6" ry="3" fill="#0a3d2e" opacity="0.15">
          <animate attributeName="cy" values="28;22;28" dur="3s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.15;0.05;0.15" dur="3s" repeatCount="indefinite" />
        </ellipse>
        <ellipse cx="55" cy="25" rx="4" ry="2" fill="#0a3d2e" opacity="0.1">
          <animate attributeName="cy" values="25;18;25" dur="4s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.1;0.03;0.1" dur="4s" repeatCount="indefinite" />
        </ellipse>

        {/* Suelo */}
        <rect x="0" y="95" width="120" height="25" fill="#1a6b4a" opacity="0.1" />
        <path d="M0 100 Q30 98 60 100 T120 100" stroke="#1a6b4a" strokeWidth="1" fill="none" opacity="0.2" />
      </svg>
    </div>
  )
}

// Empty state reutilizable con ilustracion
export function EmptyState({
  title,
  description,
  action,
  actionLabel,
  onAction,
}: {
  title: string
  description: string
  action?: React.ReactNode
  actionLabel?: string
  onAction?: () => void
}) {
  return (
    <div className="text-center py-16 px-4">
      <VolcanoIllustration size={140} className="mx-auto mb-4" />
      <h3 className="text-xl font-bold text-[#0a3d2e] mb-2">{title}</h3>
      <p className="text-sm text-[#0a3d2e]/70 mb-6 max-w-md mx-auto">{description}</p>
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="bg-gradient-to-br from-[#0a3d2e] to-[#1a6b4a] hover:from-[#062920] hover:to-[#0a3d2e] text-white font-semibold px-6 py-2.5 rounded-xl shadow-volcano transition-all hover:-translate-y-0.5"
        >
          {actionLabel}
        </button>
      )}
      {action}
    </div>
  )
}
