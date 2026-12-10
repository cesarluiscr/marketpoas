'use client'

import { useState, useRef, useEffect } from 'react'
import { MessageCircle, X, Send, Bot } from 'lucide-react'

export function Chatbot() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<{ role: 'user' | 'bot'; text: string }[]>([
    { role: 'bot', text: '¡Hola! Soy el asistente de MarketPoás. ¿En qué puedo ayudarte?' },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight
  }, [messages])

  const handleSend = async () => {
    if (!input.trim() || loading) return
    const question = input.trim()
    setMessages((prev) => [...prev, { role: 'user', text: question }])
    setInput('')
    setLoading(true)
    try {
      const res = await fetch('/api/ai/chatbot', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question }),
      })
      const data = await res.json()
      if (res.ok && data.answer) {
        setMessages((prev) => [...prev, { role: 'bot', text: data.answer }])
      } else {
        setMessages((prev) => [...prev, { role: 'bot', text: 'No pude responder en este momento. Escribe a admin@marketpoas.cr' }])
      }
    } catch {
      setMessages((prev) => [...prev, { role: 'bot', text: 'Error de conexión. Intenta de nuevo.' }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      {/* Boton flotante */}
      <button
        onClick={() => setOpen(!open)}
        className="fixed bottom-20 right-4 z-40 h-12 w-12 rounded-full bg-gradient-to-br from-[#0a3d2e] to-[#1a6b4a] text-white shadow-volcano-lg flex items-center justify-center hover:scale-110 transition-transform"
        aria-label="Asistente IA"
      >
        {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
      </button>

      {/* Panel del chatbot */}
      {open && (
        <div className="fixed bottom-36 right-4 z-40 w-80 max-w-[90vw] bg-white rounded-3xl shadow-volcano-lg border border-[#0a3d2e]/10 overflow-hidden flex flex-col" style={{ maxHeight: '60vh' }}>
          {/* Header */}
          <div className="bg-gradient-to-br from-[#0a3d2e] to-[#1a6b4a] text-white p-3 flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-white/15 flex items-center justify-center">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <div className="font-semibold text-sm">Asistente MarketPoás</div>
              <div className="text-[10px] text-white/70">Pregúntame lo que quieras</div>
            </div>
          </div>

          {/* Mensajes */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-2 bg-[#fdf9ee]/30">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] px-3 py-2 rounded-2xl text-xs ${m.role === 'user' ? 'bg-[#0a3d2e] text-white rounded-br-sm' : 'bg-white text-[#0a3d2e] border border-[#0a3d2e]/10 rounded-bl-sm'}`}>
                  {m.text}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-white text-[#0a3d2e]/60 border border-[#0a3d2e]/10 px-3 py-2 rounded-2xl rounded-bl-sm text-xs">
                  Escribiendo...
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <div className="p-2 border-t border-[#0a3d2e]/10 flex gap-1.5 bg-white">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleSend() }}
              placeholder="Escribe tu pregunta..."
              className="flex-1 text-xs rounded-xl border border-[#0a3d2e]/15 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#1a6b4a]/30"
              aria-label="Pregunta para el asistente"
            />
            <button
              onClick={handleSend}
              disabled={loading || !input.trim()}
              className="h-9 w-9 rounded-xl bg-[#0a3d2e] text-white flex items-center justify-center disabled:opacity-50 shrink-0"
              aria-label="Enviar"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </>
  )
}
