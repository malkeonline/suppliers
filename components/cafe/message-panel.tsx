'use client'

import { useState } from 'react'
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  RotateCcw,
  Send,
  X,
  Zap,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { getMessage, isValidPhone, sendViaApi, todayKey, waMeLink } from '@/lib/order-utils'
import { useStore } from '@/lib/store'
import type { Supplier } from '@/lib/types'

type SendState =
  | { kind: 'idle' }
  | { kind: 'confirm' }
  | { kind: 'sending' }
  | { kind: 'sent'; time: string; supplierName: string }
  | { kind: 'error'; message: string }

function formatTime(date = new Date()) {
  return new Intl.DateTimeFormat('he-IL', { hour: '2-digit', minute: '2-digit', hour12: false }).format(date)
}

export function MessagePanel({ supplier }: { supplier: Supplier }) {
  const { state, actions } = useStore()
  const draft = state.drafts[supplier.id]
  const message = getMessage(supplier, draft)
  const itemCount = Object.keys(draft?.lines ?? {}).length
  const isCustom = draft?.customMessage != null
  const phoneOk = isValidPhone(supplier.phone)
  const sentToday = state.completions[supplier.id] === todayKey()
  const quickSend = state.quickSend ?? false
  const [send, setSend] = useState<SendState>({ kind: 'idle' })
  const [scheduleTime, setScheduleTime] = useState('')
  const scheduled = state.scheduled.filter(
    (job) => job.supplierId === supplier.id && job.date === todayKey() && job.status !== 'sent',
  )
  const canSend = (itemCount > 0 || isCustom) && phoneOk
  const sending = send.kind === 'sending'

  async function dispatchDirect() {
    const text = message
    const items = Object.entries(draft?.lines ?? {}).map(([itemId, line]) => ({
      name: supplier.items.find((it) => it.id === itemId)?.name ?? itemId,
      qty: line.qty,
      unit: line.unit,
      note: line.note,
    }))
    setSend({ kind: 'sending' })
    try {
      await sendViaApi(supplier.phone, text, { supplierId: supplier.id, supplierName: supplier.name, items })
      actions.completeOrder(supplier.id, 'auto', text)
      setSend({ kind: 'sent', time: formatTime(), supplierName: supplier.name })
    } catch (err) {
      setSend({ kind: 'error', message: (err as Error).message })
    }
  }

  function onPrimary() {
    if (quickSend) dispatchDirect()
    else setSend({ kind: 'confirm' })
  }

  function openInWhatsApp() {
    window.open(waMeLink(supplier.phone, message), '_blank', 'noopener,noreferrer')
    actions.completeOrder(supplier.id, 'manual', message)
    setSend({ kind: 'idle' })
    toast.success(`ההזמנה ל${supplier.name} נפתחה בוואטסאפ ונרשמה בהיסטוריה`)
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(message)
      toast.success('ההודעה הועתקה')
    } catch {
      toast.error('לא ניתן להעתיק')
    }
  }

  function schedule(e: React.FormEvent) {
    e.preventDefault()
    if (!scheduleTime) return
    actions.scheduleSend(supplier.id, scheduleTime, message)
    toast.success(`השליחה תוזמנה להיום ב-${scheduleTime}. השאירו את האפליקציה פתוחה.`)
    setScheduleTime('')
  }

  return (
    <section aria-labelledby="msg-title" className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h2 id="msg-title" className="font-heading text-lg font-semibold">
          הודעת ההזמנה
        </h2>
        {sentToday && (
          <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">נשלח היום</span>
        )}
      </div>

      <div className="relative rounded-xl border bg-paper p-1 shadow-sm">
        <div aria-hidden className="mx-3 border-b-2 border-dashed border-border pt-2" />
        <Label htmlFor="order-message" className="sr-only">
          תוכן ההודעה
        </Label>
        <Textarea
          id="order-message"
          value={message}
          onChange={(e) => actions.setCustomMessage(supplier.id, e.target.value)}
          rows={Math.min(16, Math.max(6, message.split('\n').length + 1))}
          className="resize-y border-0 bg-transparent px-4 py-3 text-base leading-relaxed shadow-none focus-visible:ring-0 dark:bg-transparent"
        />
        <div className="flex items-center justify-between gap-2 border-t border-dashed px-3 py-2 text-xs text-muted-foreground">
          <span>{isCustom ? 'נערך ידנית' : `${itemCount} פריטים · מתעדכן אוטומטית`}</span>
          {isCustom && (
            <Button variant="ghost" size="xs" onClick={() => actions.setCustomMessage(supplier.id, null)}>
              <RotateCcw aria-hidden />
              אפס לרשימה
            </Button>
          )}
        </div>
      </div>

      {!phoneOk && (
        <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          חסר מספר טלפון תקין לספק. ערכו את פרטי הספק כדי לשלוח.
        </p>
      )}

      <div aria-live="polite" className="flex flex-col gap-2 empty:hidden">
        {send.kind === 'sent' && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-xl bg-primary px-4 py-3 text-primary-foreground shadow-sm"
          >
            <CheckCircle2 className="mt-0.5 size-6 shrink-0" aria-hidden />
            <div className="flex flex-1 flex-col gap-0.5">
              <p className="font-semibold text-pretty">
                {'ההזמנה נשלחה בהצלחה ל-'}
                {send.supplierName}
                {' בשעה '}
                <span dir="ltr">{send.time}</span>
                {' ✓'}
              </p>
              <p className="text-sm text-primary-foreground/80">נרשמה בהיסטוריה, הרשימה אופסה והתראות החובה נסגרו להיום.</p>
            </div>
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label="סגור הודעה"
              className="text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground"
              onClick={() => setSend({ kind: 'idle' })}
            >
              <X aria-hidden />
            </Button>
          </div>
        )}

        {send.kind === 'error' && (
          <div role="alert" className="flex items-start gap-3 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3">
            <AlertTriangle className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden />
            <div className="flex flex-1 flex-col gap-0.5">
              <p className="font-semibold text-destructive">השליחה נכשלה</p>
              <p className="text-sm break-words text-foreground/80">{send.message}</p>
              <p className="text-sm text-muted-foreground">אפשר לנסות שוב, לפתוח בוואטסאפ או להעתיק את ההודעה.</p>
            </div>
          </div>
        )}

        {send.kind === 'confirm' && (
          <div className="flex flex-col gap-3 rounded-xl border-2 border-primary bg-card p-3">
            <p className="font-medium text-pretty">
              {'לשלוח עכשיו ל-'}
              {supplier.name} (<span dir="ltr">{supplier.phone}</span>)?
            </p>
            <div className="flex gap-2">
              <Button className="h-11 flex-1 text-base" onClick={dispatchDirect} autoFocus>
                <Send aria-hidden />
                כן, שלח
              </Button>
              <Button variant="outline" className="h-11" onClick={() => setSend({ kind: 'idle' })}>
                ביטול
              </Button>
            </div>
          </div>
        )}
      </div>

      {send.kind !== 'confirm' && (
        <Button
          size="lg"
          className="h-14 w-full text-lg font-semibold shadow-md"
          onClick={onPrimary}
          disabled={!canSend || sending}
          aria-busy={sending}
        >
          {sending ? (
            <>
              <Loader2 className="size-5 animate-spin" aria-hidden />
              שולח הודעה לוואטסאפ של הספק...
            </>
          ) : (
            <>
              {quickSend ? <Zap className="size-5" aria-hidden /> : <Send className="size-5" aria-hidden />}
              {send.kind === 'error' ? 'נסה שוב לשלוח ישירות' : 'שלח הזמנה ישירות לוואטסאפ'}
            </>
          )}
        </Button>
      )}

      <div className="flex items-center justify-between gap-3 rounded-xl bg-muted px-3 py-2.5">
        <Label htmlFor="quick-send" className="flex flex-col items-start gap-0.5">
          <span className="flex items-center gap-1.5 text-sm font-medium">
            <Zap className="size-4 text-accent" aria-hidden />
            שליחה מהירה בלחיצה אחת
          </span>
          <span className="text-xs font-normal text-muted-foreground">שולח מיד, בלי שלב אישור</span>
        </Label>
        <Switch id="quick-send" checked={quickSend} onCheckedChange={actions.setQuickSend} />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" onClick={openInWhatsApp} disabled={!canSend || sending}>
          <ExternalLink aria-hidden />
          פתח באפליקציית וואטסאפ
        </Button>
        <Button variant="outline" onClick={copy} disabled={sending}>
          <Copy aria-hidden />
          העתק הודעה
        </Button>
      </div>

      <form onSubmit={schedule} className="flex flex-col gap-2 rounded-xl border bg-card p-3">
        <Label htmlFor="schedule-time" className="flex items-center gap-2 text-sm">
          <CalendarClock className="size-4 text-primary" aria-hidden />
          תזמון שליחה אוטומטית להיום
        </Label>
        <div className="flex gap-2">
          <Input
            id="schedule-time"
            type="time"
            value={scheduleTime}
            onChange={(e) => setScheduleTime(e.target.value)}
            className="flex-1"
            dir="ltr"
          />
          <Button type="submit" variant="secondary" disabled={!scheduleTime || !canSend}>
            תזמן
          </Button>
        </div>
        {scheduled.length > 0 && (
          <ul className="flex flex-col gap-1 pt-1">
            {scheduled.map((job) => (
              <li key={job.id} className="flex items-center justify-between rounded-lg bg-muted px-3 py-1.5 text-sm">
                <span>
                  {job.time} ·{' '}
                  {job.status === 'pending' ? 'ממתין' : job.status === 'sending' ? 'שולח...' : 'נכשל'}
                </span>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`בטל תזמון ${job.time}`}
                  onClick={() => actions.cancelScheduled(job.id)}
                >
                  <X aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </form>
    </section>
  )
}
