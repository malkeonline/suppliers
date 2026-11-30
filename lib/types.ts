export type Item = {
  id: string
  name: string
  category: string
  unit: string
  defaultQty: number
  isDefault: boolean
}

export type Supplier = {
  id: string
  name: string
  phone: string
  greeting: string
  footer: string
  items: Item[]
  categories?: string[]
}

export type DraftLine = {
  qty: number
  unit: string
  note: string
}

export type Draft = {
  lines: Record<string, DraftLine>
  customMessage: string | null
}

export type Frequency = 'daily' | 'weekly'

export type MandatoryAlert = {
  id: string
  title: string
  supplierId: string
  frequency: Frequency
  days: number[]
  time: string
  mandatory: boolean
  enabled: boolean
  escalate: boolean
}

export type AlertDayStatus = {
  date: string
  acknowledged: boolean
  snoozeCount: number
  snoozedUntil: number | null
  escalated: boolean
  notified: boolean
}

export type OrderStatus = 'auto' | 'manual'

export type OrderLog = {
  id: string
  supplierId: string
  supplierName: string
  timestamp: number
  status: OrderStatus
  message: string
  lines: Record<string, DraftLine>
}

export type ScheduledSend = {
  id: string
  supplierId: string
  date: string
  time: string
  message: string
  status: 'pending' | 'sending' | 'sent' | 'failed'
}

export type AppState = {
  version: number
  suppliers: Supplier[]
  drafts: Record<string, Draft>
  alerts: MandatoryAlert[]
  alertStatus: Record<string, AlertDayStatus>
  completions: Record<string, string>
  history: OrderLog[]
  scheduled: ScheduledSend[]
  managerPhone: string
  quickSend?: boolean
  defaultSupplierId?: string | null
}
