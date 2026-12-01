// Rate limiter simple en memoria (suficiente para una sola instancia de Vercel).
// Limita por IP o por combinacion IP+ruta. No es perfecto en serverless multi-instancia
// pero frena el brute-force y el spam mas obvio.

type Bucket = { count: number; resetAt: number }
const buckets = new Map<string, Bucket>()

// Limpiar buckets expirados cada 5 minutos para no fugas de memoria
let lastCleanup = 0
function cleanup(now: number) {
  if (now - lastCleanup < 5 * 60 * 1000) return
  lastCleanup = now
  for (const [k, b] of buckets) {
    if (b.resetAt < now) buckets.delete(k)
  }
}

/**
 * Verifica si una IP puede hacer una peticion mas.
 * Devuelve { ok, retryAfter }.
 * max: peticiones permitidas en la ventana.
 * windowSec: duracion de la ventana en segundos.
 */
export function rateLimit(
  key: string,
  max: number,
  windowSec: number
): { ok: boolean; retryAfter: number; remaining: number } {
  const now = Date.now()
  cleanup(now)
  const existing = buckets.get(key)
  if (!existing || existing.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowSec * 1000 })
    return { ok: true, retryAfter: 0, remaining: max - 1 }
  }
  if (existing.count >= max) {
    return { ok: false, retryAfter: Math.ceil((existing.resetAt - now) / 1000), remaining: 0 }
  }
  existing.count++
  return { ok: true, retryAfter: 0, remaining: max - existing.count }
}

// Helper para extraer IP de una request
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0].trim()
  const real = request.headers.get('x-real-ip')
  if (real) return real.trim()
  return 'unknown'
}
