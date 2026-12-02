// Servicio de envio de emails y SMS con fallback demo.
// Si RESEND_API_KEY no esta configurado, el codigo se devuelve para mostrarlo
// en la UI (modo demo) en lugar de enviarlo por email real.

export type EmailResult = {
  ok: boolean
  demo?: boolean  // true si no se envio por email real (modo demo)
  code?: string   // codigo generado (solo en modo demo)
  error?: string
}

// Genera un codigo de 6 digitos como string
export function generate6DigitCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000))
}

// Genera un codigo alfanumerico de N caracteres (para tokens URL)
export function generateToken(length: number = 32): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let token = ''
  for (let i = 0; i < length; i++) token += chars[Math.floor(Math.random() * chars.length)]
  return token
}

// Envia un email con el codigo de verificacion.
// RESEND_API_KEY opcional. Si no esta, devuelve el codigo en `demo` mode.
export async function sendVerificationEmail(
  email: string,
  code: string,
  purpose: 'verify-email' | 'reset-password' = 'verify-email'
): Promise<EmailResult> {
  const resendKey = process.env.RESEND_API_KEY
  if (!resendKey) {
    // Modo demo: no enviar email, devolver el codigo para mostrarlo
    return { ok: true, demo: true, code }
  }

  try {
    const subject = purpose === 'verify-email'
      ? 'Verifica tu email en MarketPoás'
      : 'Código para restablecer tu contraseña - MarketPoás'

    const body = purpose === 'verify-email'
      ? `Tu código de verificación es: ${code}. Válido por 15 minutos. Si no solicitaste esto, ignora este correo.`
      : `Usa este código para restablecer tu contraseña: ${code}. Válido por 15 minutos. Si no lo solicitaste, ignora este correo.`

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'MarketPoás <noreply@marketpoas.cr>',
        to: [email],
        subject,
        text: body,
        html: `<div style="font-family:system-ui;max-width:480px;margin:0 auto;padding:24px;color:#0a3d2e;">
          <h2 style="color:#0a3d2e">🌋 MarketPoás</h2>
          <p>${body}</p>
          <p style="font-size:32px;font-weight:bold;letter-spacing:6px;color:#1a6b4a;background:#fdf9ee;padding:16px;border-radius:8px;text-align:center">${code}</p>
          <p style="font-size:12px;color:#888">Si no solicitaste este correo, puedes ignorarlo.</p>
        </div>`,
      }),
    })
    if (!res.ok) {
      const text = await res.text()
      return { ok: false, error: `Resend error: ${text.slice(0, 100)}` }
    }
    return { ok: true }
  } catch (e: any) {
    return { ok: false, error: e?.message || 'Network error' }
  }
}

// Envia un SMS con el codigo de verificacion de telefono.
// TWILIO_ACCOUNT_SID + TWILIO_AUTH_TOKEN + TWILIO_PHONE_FROM requeridos.
export async function sendVerificationSms(phone: string, code: string): Promise<EmailResult> {
  const sid = process.env.TWILIO_ACCOUNT_SID
  const token = process.env.TWILIO_AUTH_TOKEN
  const from = process.env.TWILIO_PHONE_FROM
  if (!sid || !token || !from) {
    return { ok: true, demo: true, code }
  }

  try {
    // Normalizar phone a formato E.164 (+50688889999)
    let to = phone.replace(/[^0-9+]/g, '')
    if (!to.startsWith('+')) {
      if (to.length === 8) to = '+506' + to  // Costa Rica
      else if (to.length === 11) to = '+' + to
    }

    const auth = Buffer.from(`${sid}:${token}`).toString('base64')
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        From: from,
        To: to,
        Body: `MarketPoás: tu código de verificación es ${code}. Válido por 15 minutos.`,
      }),
    })
    if (!res.ok) {
      const text = await res.text()
      return { ok: false, error: `Twilio error: ${text.slice(0, 100)}` }
    }
    return { ok: true }
  } catch (e: any) {
    return { ok: false, error: e?.message || 'Network error' }
  }
}
