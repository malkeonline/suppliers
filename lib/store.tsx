'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { createSeedState, rahatSupplier, SEED_VERSION, STORAGE_KEY } from './seed'
import { categoryOf, getCategories, todayKey, uid } from './order-utils'
import type {
  AlertDayStatus,
  AppState,
  DraftLine,
  Item,
  MandatoryAlert,
  OrderStatus,
  Supplier,
} from './types'

type Updater = (fn: (s: AppState) => AppState) => void

const MAX_HISTORY = 300

function freshStatus(): AlertDayStatus {
  return {
    date: todayKey(),
    acknowledged: false,
    snoozeCount: 0,
    snoozedUntil: null,
    escalated: false,
    notified: false,
  }
}

export function getAlertStatus(state: AppState, alertId: string): AlertDayStatus {
  const status = state.alertStatus[alertId]
  return status && status.date === todayKey() ? status : freshStatus()
}

function patchStatus(s: AppState, alertId: string, patch: Partial<AlertDayStatus>): AppState {
  return {
    ...s,
    alertStatus: { ...s.alertStatus, [alertId]: { ...getAlertStatus(s, alertId), ...patch } },
  }
}

function mapSupplier(s: AppState, supplierId: string, fn: (sup: Supplier) => Supplier): AppState {
  return { ...s, suppliers: s.suppliers.map((sup) => (sup.id === supplierId ? fn(sup) : sup)) }
}

function setLines(
  s: AppState,
  supplierId: string,
  fn: (lines: Record<string, DraftLine>) => Record<string, DraftLine>,
): AppState {
  const current = s.drafts[supplierId]?.lines ?? {}
  return {
    ...s,
    drafts: { ...s.drafts, [supplierId]: { lines: fn(current), customMessage: null } },
  }
}

function createActions(update: Updater) {
  return {
    addSupplier(data: Omit<Supplier, 'id' | 'items'>) {
      const id = uid()
      update((s) => ({ ...s, suppliers: [...s.suppliers, { ...data, id, items: [] }] }))
      return id
    },
    updateSupplier(id: string, data: Omit<Supplier, 'id' | 'items'>) {
      update((s) => mapSupplier(s, id, (sup) => ({ ...sup, ...data })))
    },
    deleteSupplier(id: string) {
      update((s) => {
        const drafts = { ...s.drafts }
        delete drafts[id]
        return {
          ...s,
          suppliers: s.suppliers.filter((sup) => sup.id !== id),
          alerts: s.alerts.filter((a) => a.supplierId !== id),
          scheduled: s.scheduled.filter((job) => job.supplierId !== id),
          defaultSupplierId: s.defaultSupplierId === id ? null : s.defaultSupplierId,
          drafts,
        }
      })
    },
    moveSupplier(id: string, offset: -1 | 1) {
      update((s) => {
        const from = s.suppliers.findIndex((sup) => sup.id === id)
        const to = from + offset
        if (from < 0 || to < 0 || to >= s.suppliers.length) return s
        const suppliers = [...s.suppliers]
        ;[suppliers[from], suppliers[to]] = [suppliers[to], suppliers[from]]
        return { ...s, suppliers }
      })
    },
    toggleDefaultSupplier(id: string) {
      update((s) => ({ ...s, defaultSupplierId: s.defaultSupplierId === id ? null : id }))
    },
    resetAll() {
      try {
        localStorage.removeItem(STORAGE_KEY)
      } catch {
        // Storage unavailable; the in-memory reset below still applies.
      }
      update(() => createSeedState())
    },

    toggleItem(supplierId: string, item: Item) {
      update((s) =>
        setLines(s, supplierId, (lines) => {
          const next = { ...lines }
          if (next[item.id]) delete next[item.id]
          else next[item.id] = { qty: item.defaultQty || 1, unit: item.unit, note: '' }
          return next
        }),
      )
    },
    patchLine(supplierId: string, itemId: string, patch: Partial<DraftLine>) {
      update((s) =>
        setLines(s, supplierId, (lines) =>
          lines[itemId] ? { ...lines, [itemId]: { ...lines[itemId], ...patch } } : lines,
        ),
      )
    },
    loadDefaults(supplierId: string) {
      update((s) => {
        const supplier = s.suppliers.find((sup) => sup.id === supplierId)
        if (!supplier) return s
        return setLines(s, supplierId, (lines) => {
          const next = { ...lines }
          for (const item of supplier.items) {
            if (item.isDefault) next[item.id] = { qty: item.defaultQty || 1, unit: item.unit, note: '' }
          }
          return next
        })
      })
    },
    clearDraft(supplierId: string) {
      update((s) => setLines(s, supplierId, () => ({})))
    },
    setCustomMessage(supplierId: string, text: string | null) {
      update((s) => ({
        ...s,
        drafts: {
          ...s.drafts,
          [supplierId]: { lines: s.drafts[supplierId]?.lines ?? {}, customMessage: text },
        },
      }))
    },

    addItem(supplierId: string, data: Omit<Item, 'id'>) {
      update((s) => mapSupplier(s, supplierId, (sup) => ({ ...sup, items: [...sup.items, { ...data, id: uid() }] })))
    },
    updateItem(supplierId: string, itemId: string, data: Omit<Item, 'id'>) {
      update((s) =>
        mapSupplier(s, supplierId, (sup) => ({
          ...sup,
          items: sup.items.map((it) => (it.id === itemId ? { ...data, id: itemId } : it)),
        })),
      )
    },
    deleteItem(supplierId: string, itemId: string) {
      update((s) => {
        const next = mapSupplier(s, supplierId, (sup) => ({
          ...sup,
          items: sup.items.filter((it) => it.id !== itemId),
        }))
        return setLines(next, supplierId, (lines) => {
          const copy = { ...lines }
          delete copy[itemId]
          return copy
        })
      })
    },

    addCategory(supplierId: string, name: string) {
      const trimmed = name.trim()
      if (!trimmed) return
      update((s) =>
        mapSupplier(s, supplierId, (sup) => {
          const categories = getCategories(sup)
          return categories.includes(trimmed) ? sup : { ...sup, categories: [...categories, trimmed] }
        }),
      )
    },
    renameCategory(supplierId: string, from: string, to: string) {
      const trimmed = to.trim()
      if (!trimmed || trimmed === from) return
      update((s) =>
        mapSupplier(s, supplierId, (sup) => {
          const categories = getCategories(sup)
          if (categories.includes(trimmed)) return sup
          return {
            ...sup,
            categories: categories.map((c) => (c === from ? trimmed : c)),
            items: sup.items.map((it) => (categoryOf(it) === from ? { ...it, category: trimmed } : it)),
          }
        }),
      )
    },
    moveCategory(supplierId: string, name: string, offset: -1 | 1) {
      update((s) =>
        mapSupplier(s, supplierId, (sup) => {
          const categories = getCategories(sup)
          const from = categories.indexOf(name)
          const to = from + offset
          if (from < 0 || to < 0 || to >= categories.length) return sup
          const next = [...categories]
          ;[next[from], next[to]] = [next[to], next[from]]
          return { ...sup, categories: next }
        }),
      )
    },
    deleteCategory(supplierId: string, name: string) {
      update((s) =>
        mapSupplier(s, supplierId, (sup) =>
          sup.items.some((it) => categoryOf(it) === name)
            ? sup
            : { ...sup, categories: getCategories(sup).filter((c) => c !== name) },
        ),
      )
    },
    setItemCategory(supplierId: string, itemId: string, category: string) {
      update((s) =>
        mapSupplier(s, supplierId, (sup) => {
          const item = sup.items.find((it) => it.id === itemId)
          if (!item || categoryOf(item) === category) return sup
          const categories = getCategories(sup)
          return {
            ...sup,
            categories,
            items: [...sup.items.filter((it) => it.id !== itemId), { ...item, category }],
          }
        }),
      )
    },
    moveItem(supplierId: string, itemId: string, offset: -1 | 1) {
      update((s) =>
        mapSupplier(s, supplierId, (sup) => {
          const index = sup.items.findIndex((it) => it.id === itemId)
          if (index < 0) return sup
          const category = categoryOf(sup.items[index])
          let target = index + offset
          while (target >= 0 && target < sup.items.length && categoryOf(sup.items[target]) !== category) {
            target += offset
          }
          if (target < 0 || target >= sup.items.length) return sup
          const items = [...sup.items]
          ;[items[index], items[target]] = [items[target], items[index]]
          return { ...sup, items }
        }),
      )
    },

    saveAlert(alert: Omit<MandatoryAlert, 'id'> & { id?: string }) {
      update((s) => {
        if (alert.id) {
          return {
            ...s,
            alerts: s.alerts.map((a) => (a.id === alert.id ? ({ ...alert, id: a.id } as MandatoryAlert) : a)),
          }
        }
        return { ...s, alerts: [...s.alerts, { ...alert, id: uid() }] }
      })
    },
    toggleAlert(id: string, enabled: boolean) {
      update((s) => ({ ...s, alerts: s.alerts.map((a) => (a.id === id ? { ...a, enabled } : a)) }))
    },
    deleteAlert(id: string) {
      update((s) => ({ ...s, alerts: s.alerts.filter((a) => a.id !== id) }))
    },
    acknowledgeAlert(id: string) {
      update((s) => patchStatus(s, id, { acknowledged: true, snoozedUntil: null }))
    },
    snoozeAlert(id: string, minutes = 10) {
      update((s) => {
        const status = getAlertStatus(s, id)
        return patchStatus(s, id, {
          snoozeCount: status.snoozeCount + 1,
          snoozedUntil: Date.now() + minutes * 60_000,
          notified: false,
        })
      })
    },
    patchAlertStatus(id: string, patch: Partial<AlertDayStatus>) {
      update((s) => patchStatus(s, id, patch))
    },
    setManagerPhone(phone: string) {
      update((s) => ({ ...s, managerPhone: phone }))
    },

    markCompleted(supplierId: string) {
      update((s) => ({ ...s, completions: { ...s.completions, [supplierId]: todayKey() } }))
    },
    logOrder(supplierId: string, status: OrderStatus, message: string) {
      update((s) => {
        const supplier = s.suppliers.find((sup) => sup.id === supplierId)
        if (!supplier) return s
        const entry = {
          id: uid(),
          supplierId,
          supplierName: supplier.name,
          timestamp: Date.now(),
          status,
          message,
          lines: s.drafts[supplierId]?.lines ?? {},
        }
        return { ...s, history: [entry, ...s.history].slice(0, MAX_HISTORY) }
      })
    },
    /** Logs the order, marks the supplier done today, closes its mandatory alerts and resets the draft. */
    completeOrder(supplierId: string, status: OrderStatus, message: string) {
      update((s) => {
        const supplier = s.suppliers.find((sup) => sup.id === supplierId)
        if (!supplier) return s
        const entry = {
          id: uid(),
          supplierId,
          supplierName: supplier.name,
          timestamp: Date.now(),
          status,
          message,
          lines: s.drafts[supplierId]?.lines ?? {},
        }
        let next: AppState = {
          ...s,
          history: [entry, ...s.history].slice(0, MAX_HISTORY),
          completions: { ...s.completions, [supplierId]: todayKey() },
          drafts: { ...s.drafts, [supplierId]: { lines: {}, customMessage: null } },
        }
        for (const alert of s.alerts) {
          if (alert.supplierId === supplierId) {
            next = patchStatus(next, alert.id, { acknowledged: true, snoozedUntil: null })
          }
        }
        return next
      })
    },
    setQuickSend(quickSend: boolean) {
      update((s) => ({ ...s, quickSend }))
    },
    restoreOrder(logId: string) {
      update((s) => {
        const entry = s.history.find((h) => h.id === logId)
        if (!entry) return s
        return {
          ...s,
          drafts: { ...s.drafts, [entry.supplierId]: { lines: entry.lines, customMessage: entry.message } },
        }
      })
    },
    deleteHistory(logId: string) {
      update((s) => ({ ...s, history: s.history.filter((h) => h.id !== logId) }))
    },

    scheduleSend(supplierId: string, time: string, message: string) {
      update((s) => ({
        ...s,
        scheduled: [
          ...s.scheduled,
          { id: uid(), supplierId, date: todayKey(), time, message, status: 'pending' },
        ],
      }))
    },
    setScheduledStatus(id: string, status: 'pending' | 'sending' | 'sent' | 'failed') {
      update((s) => ({ ...s, scheduled: s.scheduled.map((job) => (job.id === id ? { ...job, status } : job)) }))
    },
    cancelScheduled(id: string) {
      update((s) => ({ ...s, scheduled: s.scheduled.filter((job) => job.id !== id) }))
    },
  }
}

export type Actions = ReturnType<typeof createActions>

type StoreValue = {
  state: AppState
  stateRef: React.RefObject<AppState>
  actions: Actions
  hydrated: boolean
  activeSupplierId: string | null
  setActiveSupplierId: (id: string | null) => void
}

const StoreContext = createContext<StoreValue | null>(null)

function loadState(): AppState {
  const seed = createSeedState()
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return seed
    const parsed = JSON.parse(raw) as Partial<AppState>
    const merged = { ...seed, ...parsed }
    if ((parsed.version ?? 1) < SEED_VERSION) {
      if (!merged.suppliers.some((sup) => sup.id === rahatSupplier.id)) {
        merged.suppliers = [...merged.suppliers, rahatSupplier]
      }
      merged.version = SEED_VERSION
    }
    const today = todayKey()
    merged.scheduled = (merged.scheduled ?? []).filter((job) => job.date === today || job.status === 'pending')
    return merged
  } catch {
    return seed
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(createSeedState)
  const [hydrated, setHydrated] = useState(false)
  const [activeSupplierId, setActiveSupplierId] = useState<string | null>(null)
  const stateRef = useRef(state)
  stateRef.current = state

  useEffect(() => {
    const loaded = loadState()
    setState(loaded)
    if (loaded.defaultSupplierId) setActiveSupplierId(loaded.defaultSupplierId)
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Storage quota or private mode; the app keeps working in memory.
    }
  }, [state, hydrated])

  const reminderSnapshot = useMemo(
    () =>
      JSON.stringify({
        alerts: state.alerts,
        completions: state.completions,
        alertStatus: state.alertStatus,
        managerPhone: state.managerPhone,
        suppliers: state.suppliers.map((s) => ({ id: s.id, name: s.name })),
      }),
    [state.alerts, state.completions, state.alertStatus, state.managerPhone, state.suppliers],
  )

  useEffect(() => {
    if (!hydrated) return
    const timer = setTimeout(() => {
      fetch('/api/push/sync', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: reminderSnapshot }).catch(
        () => {},
      )
    }, 1500)
    return () => clearTimeout(timer)
  }, [reminderSnapshot, hydrated])

  const update = useCallback<Updater>((fn) => setState((s) => fn(s)), [])
  const actions = useMemo(() => createActions(update), [update])

  const value = useMemo(
    () => ({ state, stateRef, actions, hydrated, activeSupplierId, setActiveSupplierId }),
    [state, actions, hydrated, activeSupplierId],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used within StoreProvider')
  return ctx
}
