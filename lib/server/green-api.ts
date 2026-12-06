import 'server-only'

/** Normalizes 050-1234567, +972501234567, 0501234567, 972-0501234567 to 972501234567@c.us */
export function toChatId(phone: string) {
  let digits = phone.replace(/\D/g, '')
  if (digits.startsWith('00972')) digits = digits.slice(2)
  if (digits.startsWith('9720')) digits = `972${digits.slice(4)}`
  else if (digits.startsWith('0')) digits = `972${digits.slice(1)}`
  if (!/^972\d{8,9}$/.test(digits)) return null
  return `${digits}@c.us`
}

export type WhatsAppResult = { ok: true; idMessage: string } | { ok: false; error: string; status: number }

export async function sendWhatsApp(chatId: string, message: string): Promise<WhatsAppResult> {
  const idInstance = process.env.GREEN_API_ID_INSTANCE
  const token = process.env.GREEN_API_TOKEN_INSTANCE
  if (!idInstance || !token) return { ok: false, error: 'חסרים פרטי חיבור ל-Green API בהגדרות השרת', status: 500 }

  const host = (process.env.GREEN_API_URL || 'https://api.green-api.com').replace(/\/$/, '')
  const url = `${host}/waInstance${encodeURIComponent(idInstance)}/sendMessage/${encodeURIComponent(token)}`

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chatId, message }),
      cache: 'no-store',
    })
    const raw = await res.text()
    let data: { idMessage?: string; message?: string; error?: string } = {}
    try {
      data = JSON.parse(raw)
    } catch {
      // Green API sometimes returns plain text errors.
    }
    if (!res.ok || !data.idMessage) {
      const detail = data.message || data.error || raw.trim() || `HTTP ${res.status}`
      return { ok: false, error: `Green API: ${detail}`, status: 502 }
    }
    return { ok: true, idMessage: data.idMessage }
  } catch (err) {
    return { ok: false, error: `לא ניתן להתחבר ל-Green API: ${(err as Error).message}`, status: 502 }
  }
}
