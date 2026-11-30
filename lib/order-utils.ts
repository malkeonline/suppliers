import type { Draft, Supplier } from './types'

export const HEBREW_DAYS = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳'] as const

export function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
}

export function todayKey(date = new Date()) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function minutesOf(time: string) {
  const [h, m] = time.split(':').map(Number)
  return (h || 0) * 60 + (m || 0)
}

export function nowMinutes(date = new Date()) {
  return date.getHours() * 60 + date.getMinutes()
}

export function digitsOnly(phone: string) {
  return phone.replace(/\D/g, '')
}

/** Converts an Israeli number (05X-XXXXXXX) into international form without '+' (9725X...). */
export function toInternational(phone: string) {
  const digits = digitsOnly(phone)
  if (digits.startsWith('972')) return digits
  if (digits.startsWith('0')) return `972${digits.slice(1)}`
  return digits
}

export function isValidPhone(phone: string) {
  return /^9725\d{8}$|^972[2-9]\d{7,8}$/.test(toInternational(phone))
}

export function waMeLink(phone: string, message: string) {
  return `https://wa.me/${toInternational(phone)}?text=${encodeURIComponent(message)}`
}

export function buildMessage(supplier: Supplier, draft: Draft | undefined) {
  const lines = draft?.lines ?? {}
  const bullets = supplier.items
    .filter((item) => lines[item.id])
    .map((item) => {
      const line = lines[item.id]
      const note = line.note.trim() ? ` (${line.note.trim()})` : ''
      return `• ${item.name} - ${line.qty} ${line.unit}${note}`
    })
  return [supplier.greeting, ...bullets, supplier.footer].filter((part) => part.trim()).join('\n')
}

export function getMessage(supplier: Supplier, draft: Draft | undefined) {
  return draft?.customMessage ?? buildMessage(supplier, draft)
}

export const DEFAULT_CATEGORY = 'כללי'

export function categoryOf(item: { category: string }) {
  return item.category.trim() || DEFAULT_CATEGORY
}

/** Saved category order first, then any category that only exists on items. */
export function getCategories(supplier: { items: { category: string }[]; categories?: string[] }) {
  const ordered = [...(supplier.categories ?? [])]
  for (const item of supplier.items) {
    const name = categoryOf(item)
    if (!ordered.includes(name)) ordered.push(name)
  }
  return ordered
}

export function groupSupplierItems<T extends { category: string }>(supplier: {
  items: T[]
  categories?: string[]
}) {
  return getCategories(supplier).map(
    (category) => [category, supplier.items.filter((item) => categoryOf(item) === category)] as const,
  )
}

export function groupByCategory<T extends { category: string }>(items: T[]) {
  const groups = new Map<string, T[]>()
  for (const item of items) {
    const key = item.category.trim() || 'כללי'
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)!.push(item)
  }
  return Array.from(groups.entries())
}

export function formatHebrewDate(ts: number) {
  return new Intl.DateTimeFormat('he-IL', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(ts)
}

export function formatTime(ts: number) {
  return new Intl.DateTimeFormat('he-IL', { hour: '2-digit', minute: '2-digit' }).format(ts)
}

export async function sendViaApi(
  phone: string,
  message: string,
  meta: { supplierId?: string; supplierName?: string; items?: unknown } = {},
) {
  let res: Response
  try {
    res = await fetch('/api/whatsapp/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, message, ...meta }),
    })
  } catch {
    throw new Error('אין חיבור לאינטרנט. נסו לפתוח בוואטסאפ או להעתיק את ההודעה.')
  }
  const data = (await res.json().catch(() => ({}))) as { success?: boolean; idMessage?: string; error?: string }
  if (!res.ok || !data.success) throw new Error(data.error || 'שליחה נכשלה')
  return data
}
