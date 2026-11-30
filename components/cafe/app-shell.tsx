'use client'

import { useState } from 'react'
import { Bell, History, Lock, Pencil, Plus, Settings } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Toaster } from '@/components/ui/sonner'
import { cn } from '@/lib/utils'
import { pendingToday } from '@/lib/alerts'
import { getCategories, todayKey } from '@/lib/order-utils'
import { useStore } from '@/lib/store'
import { AlarmOverlay } from './alarm-overlay'
import { AlertsSheet } from './alerts-sheet'
import { ALL_CATEGORIES, CategoryBar } from './category-bar'
import { Checklist } from './checklist'
import { HistorySheet } from './history-sheet'
import { MessagePanel } from './message-panel'
import { useAppLock } from './onboarding-gate'
import { SettingsDialog } from './settings-dialog'
import { SupplierDialog } from './supplier-dialog'
import { useAlarmEngine } from './use-alarm-engine'

export function AppShell() {
  const { state, hydrated, activeSupplierId, setActiveSupplierId } = useStore()
  const activeAlarm = useAlarmEngine()
  const [alertsOpen, setAlertsOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const { lock: lockApp, faceLockEnabled } = useAppLock()
  const [supplierDialog, setSupplierDialog] = useState<'new' | 'edit' | null>(null)
  const [categoryFilter, setCategoryFilter] = useState({ supplierId: '', category: ALL_CATEGORIES })
  const [editCategories, setEditCategories] = useState(false)

  const supplier = state.suppliers.find((s) => s.id === activeSupplierId) ?? state.suppliers[0] ?? null
  const activeCategory =
    supplier && categoryFilter.supplierId === supplier.id && getCategories(supplier).includes(categoryFilter.category)
      ? categoryFilter.category
      : ALL_CATEGORIES
  const pendingCount = hydrated ? pendingToday(state).length : 0
  const today = todayKey()
  const selectedCount = supplier ? Object.keys(state.drafts[supplier.id]?.lines ?? {}).length : 0

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 bg-primary text-primary-foreground shadow-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3">
          <div className="flex flex-col">
            <h1 className="font-heading text-xl font-bold">הזמנות ספקים</h1>
  <p className="min-h-4 text-xs text-primary-foreground/75">
  {hydrated
    ? new Intl.DateTimeFormat('he-IL', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())
    : null}
  </p>
          </div>
          <div className="flex items-center gap-1">
            {faceLockEnabled && (
              <Button
                variant="ghost"
                size="icon-lg"
                className="text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground"
                aria-label="נעל אפליקציה"
                title="נעל אפליקציה"
                onClick={lockApp}
              >
                <Lock className="size-5" aria-hidden />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon-lg"
              className="text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground"
              aria-label="הגדרות"
              title="הגדרות"
              onClick={() => setSettingsOpen(true)}
            >
              <Settings className="size-5" aria-hidden />
            </Button>
            <Button
              variant="ghost"
              size="icon-lg"
              className="text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground"
              aria-label="היסטוריית הזמנות"
              onClick={() => setHistoryOpen(true)}
            >
              <History className="size-5" aria-hidden />
            </Button>
            <Button
              variant="ghost"
              size="icon-lg"
              className="relative text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground"
              aria-label={`התראות חובה${pendingCount ? `, ${pendingCount} ממתינות היום` : ''}`}
              onClick={() => setAlertsOpen(true)}
            >
              <Bell className="size-5" aria-hidden />
              {pendingCount > 0 && (
                <span className="absolute -top-0.5 -end-0.5 flex size-5 items-center justify-center rounded-full bg-accent text-[11px] font-bold text-accent-foreground">
                  {pendingCount}
                </span>
              )}
            </Button>
          </div>
        </div>

        <nav aria-label="ספקים" className="mx-auto max-w-6xl">
          <ul className="flex gap-1.5 overflow-x-auto px-4 pb-3 [scrollbar-width:none]">
            {state.suppliers.map((s) => {
              const active = s.id === supplier?.id
              const done = state.completions[s.id] === today
              return (
                <li key={s.id} className="shrink-0">
                  <button
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setActiveSupplierId(s.id)}
                    className={cn(
                      'flex h-9 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-accent',
                      active
                        ? 'bg-primary-foreground text-primary'
                        : 'bg-primary-foreground/10 text-primary-foreground hover:bg-primary-foreground/20',
                    )}
                  >
                    {s.name}
                    {done && <span aria-label="נשלח היום" className="size-2 rounded-full bg-accent" />}
                  </button>
                </li>
              )
            })}
            <li className="shrink-0">
              <button
                type="button"
                onClick={() => setSupplierDialog('new')}
                className="flex h-9 items-center gap-1 rounded-full border border-dashed border-primary-foreground/40 px-3 text-sm text-primary-foreground/90 outline-none hover:bg-primary-foreground/10 focus-visible:ring-3 focus-visible:ring-accent"
              >
                <Plus className="size-4" aria-hidden />
                ספק
              </button>
            </li>
          </ul>
        </nav>
        {hydrated && supplier && (
          <div className="text-foreground">
            <CategoryBar
              supplier={supplier}
              selected={activeCategory}
              onSelect={(category) => setCategoryFilter({ supplierId: supplier.id, category })}
              editMode={editCategories}
              onEditModeChange={setEditCategories}
            />
          </div>
        )}
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-5 pb-28 lg:pb-8">
        {!hydrated ? (
          <p className="py-20 text-center text-muted-foreground">טוען...</p>
        ) : supplier ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-col">
                <h2 className="font-heading text-2xl font-bold text-balance">{supplier.name}</h2>
                <p className="text-sm text-muted-foreground" dir="ltr" style={{ textAlign: 'right' }}>
                  {supplier.phone || 'ללא מספר טלפון'}
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={() => setSupplierDialog('edit')}>
                <Pencil aria-hidden />
                פרטי ספק
              </Button>
            </div>
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-start">
              <Checklist supplier={supplier} category={activeCategory} editMode={editCategories} />
              <div id="order-panel" className="scroll-mt-32 lg:sticky lg:top-36">
                <MessagePanel key={supplier.id} supplier={supplier} />
              </div>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center gap-4 py-20 text-center">
            <p className="text-muted-foreground">אין ספקים עדיין.</p>
            <Button onClick={() => setSupplierDialog('new')}>
              <Plus aria-hidden />
              הוסיפו ספק ראשון
            </Button>
          </div>
        )}
      </main>

      {supplier && selectedCount > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-card/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
          <Button
            size="lg"
            className="h-12 w-full text-base"
            onClick={() => document.getElementById('order-panel')?.scrollIntoView({ behavior: 'smooth' })}
          >
            {selectedCount} פריטים נבחרו · להודעה ושליחה
          </Button>
        </div>
      )}

      <SupplierDialog
        open={supplierDialog !== null}
        onOpenChange={(o) => !o && setSupplierDialog(null)}
        supplier={supplierDialog === 'edit' ? supplier : null}
      />
      <AlertsSheet open={alertsOpen} onOpenChange={setAlertsOpen} />
      <HistorySheet open={historyOpen} onOpenChange={setHistoryOpen} />
      <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
      {activeAlarm && <AlarmOverlay key={activeAlarm.id} alert={activeAlarm} />}
      <Toaster position="top-center" dir="rtl" richColors />
    </div>
  )
}
