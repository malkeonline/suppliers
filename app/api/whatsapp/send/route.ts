import { NextResponse } from 'next/server'

function toChatId(phone: string) {
  const digits = phone.replace(/\D/g, '')
  const intl = digits.startsWith('972') ? digits : digits.startsWith('0') ? `972${digits.slice(1)}` : digits
  if (!/^972\d{8,9}$/.test(intl)) return null
  return `${intl}@c.us`
}

export async function POST(req: Request) {
  let body: { phone?: unknown; message?: unknown }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'בקשה לא תקינה' }, { status: 400 })
  }

  const phone = typeof body.phone === 'string' ? body.phone : ''
  const message = typeof body.message === 'string' ? body.message.trim() : ''
  const chatId = toChatId(phone)

  if (!chatId) return NextResponse.json({ error: 'מספר טלפון לא תקין' }, { status: 400 })
  if (!message || message.length > 4000) {
    return NextResponse.json({ error: 'ההודעה ריקה או ארוכה מדי' }, { status: 400 })
  }

  const idInstance = process.env.GREEN_API_ID_INSTANCE
  const token = process.env.GREEN_API_TOKEN_INSTANCE
  if (!idInstance || !token) {
    return NextResponse.json(
      { error: 'Green API לא מוגדר (חסרים GREEN_API_ID_INSTANCE / GREEN_API_TOKEN_INSTANCE)' },
      { status: 500 },
    )
  }

  const host = (process.env.GREEN_API_URL || 'https://api.green-api.com').replace(/\/$/, '')
  const url = `${host}/waInstance${encodeURIComponent(idInstance)}/sendMessage/${encodeURIComponent(token)}`

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chatId, message }),
      cache: 'no-store',
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      return NextResponse.json({ error: `Green API החזיר שגיאה (${res.status})` }, { status: 502 })
    }
    return NextResponse.json({ ok: true, idMessage: (data as { idMessage?: string }).idMessage ?? null })
  } catch {
    return NextResponse.json({ error: 'לא ניתן להתחבר ל-Green API' }, { status: 502 })
  }
}
