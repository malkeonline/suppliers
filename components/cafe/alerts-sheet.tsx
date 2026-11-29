'use client'

import { useState } from 'react'
import { BellRing, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'
import { pendingToday, registerServiceWorker } from '@/lib/alerts'
import { HEBREW_DAYS, isValidPhone } from '@/lib/order-utils'
import { getAlertStatus, useStore } from '@/lib/store'
import type { MandatoryAlert } from '@/lib/types'

type Draft = Omit<MandatoryAlert, 'id'> & { id?: string }

export function AlertsSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { state, actions } = useStore()
  const [form, setForm] = useState<Draft | null>(null)
  const pendingIds = new Set(pendingToday(state).map((a) => a.id))
  const supplierName = (id: string) => state.suppliers.find((s) => s.id === id)?.name ?? 'ספק שנמחק'

  function newAlert(): Draft {
    return {
      title: '',
      supplierId: state.suppliers[0]?.id ?? '',
      frequency: 'weekly',
      days: [new Date().getDay() === 6 ? 0 : new Date().getDay()],
      time: '09:00',
      mandatory: true,
      enabled: true,
      escalate: false,
    }
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o)
        if (!o) setForm(null)
      }}
    >
      <SheetContent side="left" className="w-full gap-0 overflow-y-auto sm:max-w-md">
        <SheetHeader className="border-b">
          <SheetTitle className="font-heading text-lg">{form ? (form.id ? 'עריכת התראה' : 'התראה חדשה') : 'התראות חובה'}</SheetTitle>
          <SheetDescription>
            {form ? 'ההתראה תצלצל עד שההזמנה תישלח לספק.' : 'תזכורות שלא נעלמות עד שההזמנה יוצאת.'}
          </SheetDescription>
        </SheetHeader>

        {form ? (
          <AlertForm
            value={form}
            onChange={setForm}
            onCancel={() => setForm(null)}
            onSave={() => {
              actions.saveAlert(form)
              setForm(null)
              toast.success('ההתראה נשמרה')
            }}
          />
        ) : (
          <div className="flex flex-col gap-4 p-4">
            <NotificationPermission />

            <ul className="flex flex-col gap-2">
              {state.alerts.length === 0 && (
                <li className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                  אין עדיין התראות.
                </li>
              )}
              {state.alerts.map((alert) => {
                const isPending = pendingIds.has(alert.id)
                const status = getAlertStatus(state, alert.id)
                return (
                  <li
                    key={alert.id}
                    className={cn(
                      'flex flex-col gap-2 rounded-xl border bg-card p-3',
                      !alert.enabled && 'opacity-60',
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <span className="font-medium">{alert.title || `הזמנה מ${supplierName(alert.supplierId)}`}</span>
                        <span className="text-sm text-muted-foreground">
                          {supplierName(alert.supplierId)} · {alert.time} ·{' '}
                          {alert.frequency === 'daily' && alert.days.length === 0
                            ? 'כל יום'
                            : alert.days.map((d) => HEBREW_DAYS[d] ?? 'ש׳').join(' ')}
                        </span>
                      </div>
                      <Switch
                        checked={alert.enabled}
                        onCheckedChange={(v) => actions.toggleAlert(alert.id, v)}
                        aria-label={`הפעל התראה ${alert.title}`}
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5 text-xs">
                        {alert.mandatory && (
                          <span className="rounded-full bg-destructive/10 px-2 py-0.5 font-medium text-destructive">חובה</span>
                        )}
                        {alert.escalate && (
                          <span className="rounded-full bg-accent px-2 py-0.5 font-medium text-accent-foreground">
                            הסלמה למנהל
                          </span>
                        )}
                        {isPending && alert.enabled && (
                          <span className="rounded-full bg-secondary px-2 py-0.5 text-secondary-foreground">
                            ממתין היום{status.snoozeCount > 0 ? ` · נדחה ${status.snoozeCount}` : ''}
                          </span>
                        )}
                      </div>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon-sm" aria-label="ערוך" onClick={() => setForm(alert)}>
                          <Pencil aria-hidden />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label="מחק"
                          className="text-destructive"
                          onClick={() => actions.deleteAlert(alert.id)}
                        >
                          <Trash2 aria-hidden />
                        </Button>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>

            <Button onClick={() => setForm(newAlert())} disabled={state.suppliers.length === 0}>
              <Plus aria-hidden />
              התראה חדשה
            </Button>

            <ManagerPhone />
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}

function AlertForm({
  value,
  onChange,
  onSave,
  onCancel,
}: {
  value: Draft
  onChange: (v: Draft) => void
  onSave: () => void
  onCancel: () => void
}) {
  const { state } = useStore()
  const set = (patch: Partial<Draft>) => onChange({ ...value, ...patch })
  const allDays = [0, 1, 2, 3, 4, 5, 6]
  const daysValid = value.frequency === 'daily' || value.days.length > 0

  return (
    <form
      className="flex flex-col gap-4 p-4"
      onSubmit={(e) => {
        e.preventDefault()
        if (value.supplierId && daysValid) onSave()
      }}
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor="al-title">כותרת</Label>
        <Input
          id="al-title"
          value={value.title}
          placeholder="לדוגמה: הזמנת ירקות לשבוע"
          onChange={(e) => set({ title: e.target.value })}
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="al-sup">ספק</Label>
        <select
          id="al-sup"
          value={value.supplierId}
          onChange={(e) => set({ supplierId: e.target.value })}
          className="h-9 rounded-lg border border-input bg-card px-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {state.suppliers.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">תדירות</legend>
        <div className="grid grid-cols-2 gap-2">
          {(['weekly', 'daily'] as const).map((f) => (
            <Button
              key={f}
              type="button"
              variant={value.frequency === f ? 'default' : 'outline'}
              aria-pressed={value.frequency === f}
              onClick={() => set({ frequency: f, days: f === 'daily' ? [] : value.days.length ? value.days : [0] })}
            >
              {f === 'weekly' ? 'בימים מסוימים' : 'כל יום'}
            </Button>
          ))}
        </div>
        {value.frequency === 'weekly' && (
          <div className="flex flex-wrap gap-1.5 pt-1" role="group" aria-label="ימים בשבוע">
            {allDays.map((d) => {
              const on = value.days.includes(d)
              return (
                <Button
                  key={d}
                  type="button"
                  size="icon"
                  variant={on ? 'default' : 'outline'}
                  aria-pressed={on}
                  aria-label={`יום ${HEBREW_DAYS[d] ?? 'ש׳'}`}
                  onClick={() =>
                    set({ days: on ? value.days.filter((x) => x !== d) : [...value.days, d].sort() })
                  }
                  className="size-10"
                >
                  {HEBREW_DAYS[d] ?? 'ש׳'}
                </Button>
              )
            })}
          </div>
        )}
        {!daysValid && <p className="text-xs text-destructive">בחרו לפחות יום אחד</p>}
      </fieldset>

      <div className="flex flex-col gap-2">
        <Label htmlFor="al-time">שעה</Label>
        <Input id="al-time" type="time" dir="ltr" value={value.time} onChange={(e) => set({ time: e.target.value })} required />
      </div>

      <Label className="flex items-start gap-3 rounded-lg border p-3 font-normal">
        <Checkbox checked={value.mandatory} onCheckedChange={(v) => set({ mandatory: Boolean(v) })} className="mt-0.5" />
        <span className="flex flex-col gap-0.5">
          <span className="font-medium">התראת חובה</span>
          <span className="text-xs text-muted-foreground">מסך חוסם עם צליל, עד שמאשרים או שולחים</span>
        </span>
      </Label>
      <Label className="flex items-start gap-3 rounded-lg border p-3 font-normal">
        <Checkbox checked={value.escalate} onCheckedChange={(v) => set({ escalate: Boolean(v) })} className="mt-0.5" />
        <span className="flex flex-col gap-0.5">
          <span className="font-medium">הסלמה למנהל</span>
          <span className="text-xs text-muted-foreground">שליחת הודעת וואטסאפ למנהל כשההתראה מצלצלת</span>
        </span>
      </Label>

      <div className="flex gap-2">
        <Button type="submit" className="flex-1" disabled={!value.supplierId || !daysValid}>
          שמור התראה
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          ביטול
        </Button>
      </div>
    </form>
  )
}

function NotificationPermission() {
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    typeof Notification === 'undefined' ? 'unsupported' : Notification.permission,
  )

  if (permission === 'granted') return null

  return (
    <div className="flex flex-col gap-2 rounded-xl bg-accent/40 p-3 text-sm text-accent-foreground">
      <p className="flex items-center gap-2 font-medium">
        <BellRing className="size-4" aria-hidden />
        {permission === 'unsupported' ? 'הדפדפן לא תומך בהתראות מערכת' : 'הפעילו התראות מערכת'}
      </p>
      {permission === 'denied' ? (
        <p>ההתראות חסומות. אפשרו אותן בהגדרות הדפדפן.</p>
      ) : permission === 'default' ? (
        <>
          <p>כך תקבלו התראה גם כשהאפליקציה ברקע. באייפון: הוסיפו קודם למסך הבית.</p>
          <Button
            size="sm"
            className="self-start"
            onClick={async () => {
              await registerServiceWorker()
              setPermission(await Notification.requestPermission())
            }}
          >
            אפשר התראות
          </Button>
        </>
      ) : null}
    </div>
  )
}

function ManagerPhone() {
  const { state, actions } = useStore()
  const [phone, setPhone] = useState(state.managerPhone)
  const invalid = phone.trim() !== '' && !isValidPhone(phone)

  return (
    <form
      className="flex flex-col gap-2 border-t pt-4"
      onSubmit={(e) => {
        e.preventDefault()
        if (invalid) return
        actions.setManagerPhone(phone.trim())
        toast.success('מספר המנהל נשמר')
      }}
    >
      <Label htmlFor="mgr-phone">טלפון מנהל להסלמה</Label>
      <div className="flex gap-2">
        <Input
          id="mgr-phone"
          type="tel"
          dir="ltr"
          className="flex-1 text-end"
          placeholder="050-0000000"
          value={phone}
          aria-invalid={invalid}
          onChange={(e) => setPhone(e.target.value)}
        />
        <Button type="submit" variant="secondary" disabled={invalid || phone === state.managerPhone}>
          שמור
        </Button>
      </div>
    </form>
  )
}
