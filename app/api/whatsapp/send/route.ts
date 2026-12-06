import { NextResponse } from 'next/server'
import { sendWhatsApp, toChatId } from '@/lib/server/green-api'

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

  const result = await sendWhatsApp(chatId, message)
  if (!result.ok) return fail(result.error, result.status)
  return NextResponse.json({ success: true, idMessage: result.idMessage })
}
