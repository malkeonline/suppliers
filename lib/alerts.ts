import { getAlertStatus } from './store'
import { minutesOf, nowMinutes, todayKey } from './order-utils'
import type { AppState, MandatoryAlert } from './types'

export const MAX_SNOOZES = 2

export function runsToday(alert: MandatoryAlert, date = new Date()) {
  const day = date.getDay()
  if (alert.frequency === 'daily' && alert.days.length === 0) return true
  return alert.days.includes(day)
}

/** Alerts scheduled for today that still need an order (regardless of whether their hour has arrived). */
export function pendingToday(state: AppState, date = new Date()) {
  const today = todayKey(date)
  return state.alerts.filter(
    (alert) =>
      alert.enabled &&
      runsToday(alert, date) &&
      state.completions[alert.supplierId] !== today &&
      !getAlertStatus(state, alert.id).acknowledged,
  )
}

/** Alerts whose time has arrived and that are not currently snoozed. */
export function dueAlerts(state: AppState, date = new Date()) {
  return pendingToday(state, date).filter((alert) => {
    if (nowMinutes(date) < minutesOf(alert.time)) return false
    const status = getAlertStatus(state, alert.id)
    return !(status.snoozedUntil && date.getTime() < status.snoozedUntil)
  })
}

export async function registerServiceWorker() {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null
  try {
    return await navigator.serviceWorker.register('/sw.js')
  } catch {
    return null
  }
}

export async function showSystemNotification(title: string, body: string, tag: string) {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return
  const options: NotificationOptions & { vibrate?: number[] } = {
    body,
    tag,
    requireInteraction: true,
    icon: '/icon.svg',
    badge: '/icon.svg',
    dir: 'rtl',
    lang: 'he',
    vibrate: [300, 120, 300, 120, 300],
  }
  const reg = await registerServiceWorker()
  if (reg) {
    await reg.showNotification(title, options)
  } else {
    new Notification(title, options)
  }
}
