import 'server-only'
import * as webpush from 'web-push'
import { getSupabaseAdmin, isMissingTable, MISSING_TABLES_MESSAGE } from './supabase-admin'
import { normalizeVapidSubject, VAPID_PUBLIC_KEY } from '../vapid'

export type PushPayload = {
  title: string
  body: string
  url?: string
  tag?: string
  supplierId?: string
  taskId?: string
}

export type PushResult = { sent: number; removed: number; failed: number; error?: string }

let configured = false

export function getVapidPrivateKey() {
  return (process.env.VAPID_PRIVATE_KEY || process.env.privateKey || '').trim()
}

function configureVapid() {
  const privateKey = getVapidPrivateKey()
  if (!privateKey) return false
  if (!configured) {
    webpush.setVapidDetails(normalizeVapidSubject(process.env.VAPID_SUBJECT), VAPID_PUBLIC_KEY, privateKey)
    configured = true
  }
  return true
}

/** Sends one payload to every saved device, deleting endpoints the push service reports as gone. */
export async function sendPushToAll(payload: PushPayload): Promise<PushResult> {
  if (!configureVapid()) {
    return { sent: 0, removed: 0, failed: 0, error: 'חסרים מפתחות VAPID בהגדרות השרת' }
  }
  const supabase = getSupabaseAdmin()
  if (!supabase) return { sent: 0, removed: 0, failed: 0, error: 'Supabase אינו מוגדר' }

  const { data: subs, error } = await supabase.from('push_subscriptions').select('id, endpoint, p256dh, auth')
  if (error) {
    return { sent: 0, removed: 0, failed: 0, error: isMissingTable(error) ? MISSING_TABLES_MESSAGE : error.message }
  }

  const body = JSON.stringify(payload)
  const gone: string[] = []
  let sent = 0
  let failed = 0

  await Promise.all(
    (subs ?? []).map(async (sub) => {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          body,
          // No Topic header: Apple's push service rejects it with BadWebPushTopic.
          { TTL: 60 * 60, urgency: 'high' },
        )
        sent++
      } catch (err) {
        const status = (err as { statusCode?: number }).statusCode
        if (status === 404 || status === 410) gone.push(sub.id)
        else failed++
      }
    }),
  )

  if (gone.length) await supabase.from('push_subscriptions').delete().in('id', gone)
  return { sent, removed: gone.length, failed }
}
