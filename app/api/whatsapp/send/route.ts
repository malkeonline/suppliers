import { NextResponse } from 'next/server'

/** Normalizes 050-1234567, +972501234567, 0501234567, 972-0501234567 to 972501234567@c.us */
function toChatId(phone: string) {
  let digits = phone.replace(/\D/g, '')
  if (digits.startsWith('00972')) digits = digits.slice(2)
  if (digits.startsWith('9720')) digits = `972${digits.slice(4)}`
  else if (digits.startsWith('0')) digits = `972${digits.slice(1)}`
  if (!/^972\d{8,9}$/.test(digits)) return null
  return `${digits}@c.us`
}

function fail(error: string, status: number) {
  return NextResponse.json({ success: false, error }, { status })
}

export async function POST(req: Request) {
  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return fail('בקשה לא תקינה', 400)
  }

  const phone = typeof body.phone === 'string' ? body.phone : ''
  const message = typeof body.message === 'string' ? body.message.trim() : ''
  const chatId = toChatId(phone)

  if (!chatId) return fail('מספר הטלפון של הספק אינו תקין', 400)
  if (!message || message.length > 4000) return fail('ההודעה ריקה או ארוכה מדי', 400)

  const idInstance = process.env.GREEN_API_ID_INSTANCE
  const token = process.env.GREEN_API_TOKEN_INSTANCE
  if (!idInstance || !token) return fail('חסרים פרטי חיבור ל-Green API בהגדרות השרת', 500)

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
      return fail(`Green API: ${detail}`, 502)
    }
    return NextResponse.json({ success: true, idMessage: data.idMessage })
  } catch (err) {
    return fail(`לא ניתן להתחבר ל-Green API: ${(err as Error).message}`, 502)
  }
}
