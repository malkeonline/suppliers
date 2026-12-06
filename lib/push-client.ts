import { registerServiceWorker } from './alerts'

export const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? ''

export function pushSupported() {
  return typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
}

export function isStandalone() {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
}

function urlBase64ToUint8Array(base64: string) {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4)
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}

export async function getCurrentSubscription() {
  if (!pushSupported()) return null
  const reg = await navigator.serviceWorker.getRegistration()
  return (await reg?.pushManager.getSubscription()) ?? null
}

async function postJson(url: string, body: unknown, method = 'POST') {
  const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || data.success === false) throw new Error(data.error || `HTTP ${res.status}`)
  return data
}

/** Must be called directly from a tap handler: iOS only shows the permission prompt on a user gesture. */
export async function enablePush() {
  if (!pushSupported()) throw new Error('הדפדפן לא תומך בהתראות Push. באייפון יש להוסיף את האפליקציה למסך הבית.')
  if (!VAPID_PUBLIC_KEY) throw new Error('חסר מפתח NEXT_PUBLIC_VAPID_PUBLIC_KEY בהגדרות הפרויקט')

  const permission = await Notification.requestPermission()
  if (permission !== 'granted') throw new Error('ההרשאה להתראות נדחתה. אפשר לאשר בהגדרות המכשיר.')

  const reg = await registerServiceWorker()
  if (!reg) throw new Error('רישום Service Worker נכשל')
  await navigator.serviceWorker.ready

  const subscription =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY) }))

  await postJson('/api/push/subscribe', { ...subscription.toJSON(), device_label: navigator.platform || 'device' })
  return subscription
}

export async function disablePush() {
  const subscription = await getCurrentSubscription()
  if (!subscription) return
  await postJson('/api/push/subscribe', { endpoint: subscription.endpoint }, 'DELETE').catch(() => {})
  await subscription.unsubscribe()
}

export function sendTestPush(delaySeconds: number) {
  return postJson('/api/push/send-test', { delaySeconds })
}
