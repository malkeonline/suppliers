import { timingSafeEqual } from 'node:crypto'
import { NextResponse } from 'next/server'
import type { AlertDayStatus, MandatoryAlert } from '@/lib/types'
import { sendWhatsApp, toChatId } from '@/lib/server/green-api'
import { israelNow } from '@/lib/server/israel-time'
import { sendPushToAll } from '@/lib/server/push'
import { getSupabaseAdmin, isMissingTable, MISSING_TABLES_MESSAGE } from '@/lib/server/supabase-admin'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a)
  const bb = Buffer.from(b)
  return ab.length === bb.length && timingSafeEqual(ab, bb)
}

/** When CRON_SECRET is set, require it as `Authorization: Bearer <secret>` or `?key=<secret>`. */
function isAuthorized(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret) return true
  const header = req.headers.get('authorization') ?? ''
  const bearer = header.startsWith('Bearer ') ? header.slice(7) : ''
  const key = new URL(req.url).searchParams.get('key') ?? ''
  return safeEqual(bearer, secret) || safeEqual(key, secret)
}

function minutesOf(time: string) {
  const [h, m] = time.split(':').map(Number)
  return (h || 0) * 60 + (m || 0)
}

export async function GET(req: Request) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  }

  const checkedAt = new Date().toISOString()
  const supabase = getSupabaseAdmin()
  if (!supabase) {
    return NextResponse.json({ success: false, checkedAt, error: 'Supabase אינו מוגדר' }, { status: 500 })
  }

  const { data: state, error } = await supabase.from('reminder_state').select('*').eq('id', 'main').maybeSingle()
  if (error) {
    const message = isMissingTable(error) ? MISSING_TABLES_MESSAGE : error.message
    return NextResponse.json({ success: false, checkedAt, error: message }, { status: 500 })
  }
  if (!state) return NextResponse.json({ success: true, checkedAt, triggeredCount: 0 })

  const now = israelNow()
  const alerts = (state.alerts ?? []) as MandatoryAlert[]
  const completions = (state.completions ?? {}) as Record<string, string>
  const alertStatus = (state.alert_status ?? {}) as Record<string, AlertDayStatus>
  const supplierNames = new Map(
    ((state.suppliers ?? []) as { id: string; name: string }[]).map((s) => [s.id, s.name]),
  )

  const { data: logs } = await supabase.from('reminder_log').select('*').eq('day', now.dateKey)
  const logByAlert = new Map((logs ?? []).map((l) => [l.alert_id as string, l]))

  const due = alerts.filter((alert) => {
    if (!alert.enabled) return false
    const runsToday = alert.days.length === 0 ? alert.frequency === 'daily' : alert.days.includes(now.weekday)
    if (!runsToday) return false
    if (completions[alert.supplierId] === now.dateKey) return false
    if (now.minutes < minutesOf(alert.time)) return false
    const status = alertStatus[alert.id]
    if (status?.date === now.dateKey && status.acknowledged) return false
    const snoozedUntil = logByAlert.get(alert.id)?.snoozed_until
    if (snoozedUntil && Date.parse(snoozedUntil) > Date.now()) return false
    return true
  })

  const managerChatId = state.manager_phone ? toChatId(state.manager_phone) : null

  const results = await Promise.all(
    due.map(async (alert) => {
      const name = supplierNames.get(alert.supplierId) ?? alert.title
      const push = await sendPushToAll({
        title: `התראת חובה: ${alert.title}`,
        body: `טרם בוצעה הזמנה ל${name} היום.`,
        url: `/?supplier=${encodeURIComponent(alert.supplierId)}`,
        tag: `alert-${alert.id}`,
        supplierId: alert.supplierId,
        taskId: alert.id,
      })

      const log = logByAlert.get(alert.id)
      let whatsappSent = Boolean(log?.whatsapp_sent)
      if (!whatsappSent && managerChatId) {
        const wa = await sendWhatsApp(managerChatId, `תזכורת חובה: טרם בוצע - ${alert.title} (${name})!`)
        whatsappSent = wa.ok
      }

      await supabase.from('reminder_log').upsert({
        alert_id: alert.id,
        day: now.dateKey,
        push_count: (log?.push_count ?? 0) + 1,
        whatsapp_sent: whatsappSent,
        snoozed_until: null,
        last_triggered_at: checkedAt,
      })

      return { alertId: alert.id, pushSent: push.sent, whatsappSent }
    }),
  )

  return NextResponse.json({ success: true, checkedAt, triggeredCount: due.length, results })
}
