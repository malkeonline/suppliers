import { NextResponse } from 'next/server'
import { sendPushToAll } from '@/lib/server/push'

export const maxDuration = 60

const MAX_DELAY_SECONDS = 30

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}))
  const requested = Number(body?.delaySeconds ?? 0)
  const delaySeconds = Number.isFinite(requested) ? Math.min(Math.max(Math.round(requested), 0), MAX_DELAY_SECONDS) : 0

  if (delaySeconds > 0) await new Promise((resolve) => setTimeout(resolve, delaySeconds * 1000))

  const result = await sendPushToAll({
    title: 'התראת ניסיון',
    body: 'ההתראות פועלות! כך תיראה תזכורת הזמנה גם כשהאפליקציה סגורה.',
    url: '/',
    tag: 'test-push',
  })

  if (result.error) return NextResponse.json({ success: false, error: result.error }, { status: 500 })
  if (result.sent === 0) {
    return NextResponse.json({ success: false, error: 'אין מכשירים רשומים להתראות', ...result }, { status: 404 })
  }
  return NextResponse.json({ success: true, delaySeconds, ...result })
}
