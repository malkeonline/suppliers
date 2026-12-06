self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

self.addEventListener('push', (event) => {
  let data = { title: 'התראת חובה', body: 'יש הזמנה שטרם נשלחה', url: '/', tag: 'mandatory-alert' }
  try {
    if (event.data) data = { ...data, ...event.data.json() }
  } catch (_) {}

  const actions = data.taskId
    ? [
        { action: 'open', title: 'פתח באפליקציה' },
        { action: 'snooze', title: 'נודניק 10 דקות' },
      ]
    : [{ action: 'open', title: 'פתח באפליקציה' }]

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: '/icon-512.png',
      badge: '/apple-touch-icon.png',
      dir: 'rtl',
      lang: 'he',
      requireInteraction: true,
      renotify: true,
      vibrate: [300, 120, 300, 120, 300],
      tag: data.tag,
      data: { url: data.url || '/', supplierId: data.supplierId, taskId: data.taskId },
      actions,
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const { url = '/', taskId } = event.notification.data || {}

  if (event.action === 'snooze' && taskId) {
    event.waitUntil(
      fetch('/api/push/snooze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ alertId: taskId }),
      }).catch(() => {}),
    )
    return
  }

  const target = new URL(url, self.location.origin).href
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if (client.url.startsWith(self.location.origin) && 'focus' in client) {
          if ('navigate' in client && client.url !== target) client.navigate(target).catch(() => {})
          return client.focus()
        }
      }
      return self.clients.openWindow(target)
    }),
  )
})
