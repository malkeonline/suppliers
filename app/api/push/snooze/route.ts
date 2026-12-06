import { NextResponse } from 'next/server'
import { israelNow } from '@/lib/server/israel-time'
import { getSupabaseAdmin } from '@/lib/server/supabase-admin'

const SNOOZE_MINUTES = 10

/** Called by the service worker's "snooze" action; the cron skips this alert until the snooze ends. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  const alertId = body?.alertId
  if (typeof alertId !== 'string' || !alertId || alertId.length > 100) {
    return NextResponse.json({ success: false }, { status: 400 })
  }
  const supabase = getSupabaseAdmin()
  if (!supabase) return NextResponse.json({ success: false }, { status: 500 })

  const day = israelNow().dateKey
  const snoozedUntil = new Date(Date.now() + SNOOZE_MINUTES * 60_000).toISOString()
  const { data: existing } = await supabase
    .from('reminder_log')
    .select('push_count, whatsapp_sent')
    .eq('alert_id', alertId)
    .eq('day', day)
    .maybeSingle()

  await supabase.from('reminder_log').upsert({
    alert_id: alertId,
    day,
    push_count: existing?.push_count ?? 0,
    whatsapp_sent: existing?.whatsapp_sent ?? false,
    snoozed_until: snoozedUntil,
  })
  return NextResponse.json({ success: true, snoozedUntil })
}
