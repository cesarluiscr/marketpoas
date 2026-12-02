import { Server } from 'socket.io'
import http from 'http'
import crypto from 'crypto'

const PORT = 3003
// Secreto compartido entre la app Next.js y este servicio. Debe definirse en .env
// de ambos procesos. El endpoint /emit solo acepta peticiones con header
// X-Chat-Secret == CHAT_SECRET.
const CHAT_SECRET = process.env.CHAT_SECRET || 'marketpoas-chat-secret-2026'
// Origen permitido para CORS (la app Next.js). Lista separada por comas.
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || 'http://localhost:3000,https://marketpoas.vercel.app').split(',')

// Conjunto en memoria de conversationId -> Set<userId> autorizados.
// En produccion deberia ser una consulta a la BD, pero como este servicio
// no tiene acceso a Prisma aqui, validamos via un token JWT firmado por la app.
// Por ahora: validar userId+conversationId con un HMAC que la app genera.
// La app envia { conversationId, signature } donde signature = HMAC(CHAT_SECRET, userId:conversationId)

function verifyConvToken(conversationId: string, signature: string): boolean {
  if (!conversationId || !signature) return false
  // La firma es HMAC-SHA256 del conversationId usando CHAT_SECRET.
  // La app la genera con el userId del usuario autenticado.
  // Aqui solo verificamos que la firma sea valida para ese conversationId.
  // (No podemos verificar el userId sin acceso a la BD, pero la firma
  // solo la puede generar la app Next.js con el secreto compartido.)
  try {
    const expected = crypto.createHmac('sha256', CHAT_SECRET).update(conversationId).digest('hex')
    // Comparacion segura contra timing attacks
    if (expected.length !== signature.length) return false
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature))
  } catch {
    return false
  }
}

const httpServer = http.createServer((req, res) => {
  // Endpoint interno para emitir eventos desde la app Next.js.
  // Requiere header X-Chat-Secret con el secreto compartido.
  if (req.method === 'POST' && req.url === '/emit') {
    if (req.headers['x-chat-secret'] !== CHAT_SECRET) {
      res.writeHead(403, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ error: 'forbidden' }))
      return
    }
    let body = ''
    req.on('data', (chunk) => { body += chunk.toString() })
    req.on('end', () => {
      try {
        const { event, room, payload } = JSON.parse(body)
        if (event && room) {
          io.to(room).emit(event, payload)
          res.writeHead(200, { 'Content-Type': 'application/json' })
          res.end(JSON.stringify({ ok: true }))
        } else {
          res.writeHead(400)
          res.end(JSON.stringify({ error: 'event and room required' }))
        }
      } catch {
        res.writeHead(400)
        res.end(JSON.stringify({ error: 'invalid json' }))
      }
    })
    return
  }

  // Healthcheck
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ ok: true, port: PORT, connections: io.engine.clientsCount }))
    return
  }

  // CORS preflight (restrictivo - solo origenes permitidos)
  if (req.method === 'OPTIONS') {
    const origin = req.headers.origin || ''
    const allowed = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0]
    res.writeHead(204, {
      'Access-Control-Allow-Origin': allowed,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Vary': 'Origin',
    })
    res.end()
    return
  }

  res.writeHead(404)
  res.end('Not Found')
})

const io = new Server(httpServer, {
  cors: {
    origin: (origin, cb) => {
      // Sin origin (mismo dominio) o en la lista de permitidos
      if (!origin || ALLOWED_ORIGINS.includes(origin)) {
        cb(null, true)
      } else {
        cb(new Error('origin not allowed'), false)
      }
    },
    methods: ['GET', 'POST'],
  },
})

io.on('connection', (socket) => {
  console.log(`[chat] connected: ${socket.id}`)

  // Unirse a una sala de conversacion SOLO si la firma es valida
  socket.on('join_conversation', (payload: { conversationId: string; signature: string }) => {
    const conversationId = typeof payload === 'string' ? payload : payload?.conversationId
    const signature = typeof payload === 'string' ? '' : payload?.signature
    if (!verifyConvToken(conversationId, signature)) {
      console.log(`[chat] ${socket.id} denied join ${conversationId}`)
      socket.emit('error', { message: 'No tienes permiso para unirte a esta conversación' })
      return
    }
    socket.join(conversationId)
    console.log(`[chat] ${socket.id} joined ${conversationId}`)
  })

  // Salir de una sala
  socket.on('leave_conversation', (conversationId: string) => {
    socket.leave(conversationId)
  })

  // Marcar como escribiendo (tambien requiere token, para no spamear)
  socket.on('typing', (payload: { conversationId: string; signature: string; isTyping: boolean }) => {
    const conversationId = typeof payload === 'string' ? payload : payload?.conversationId
    const signature = typeof payload === 'string' ? '' : payload?.signature
    if (!verifyConvToken(conversationId, signature)) return
    const isTyping = typeof payload === 'string' ? true : !!payload?.isTyping
    socket.to(conversationId).emit('typing', { from: socket.id, isTyping })
  })

  socket.on('disconnect', () => {
    console.log(`[chat] disconnected: ${socket.id}`)
  })
})

httpServer.listen(PORT, () => {
  console.log(`[chat-service] Socket.io escuchando en puerto ${PORT}`)
  console.log(`[chat-service] Origines permitidos: ${ALLOWED_ORIGINS.join(', ')}`)
})
