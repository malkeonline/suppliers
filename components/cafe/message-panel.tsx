'use client'

import { useState } from 'react'
import { CalendarClock, Copy, Loader2, MessageCircle, RotateCcw, Send, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { getMessage, isValidPhone, sendViaApi, todayKey, waMeLink } from '@/lib/order-utils'
import { useStore } from '@/lib/store'
import type { Supplier } from '@/lib/types'

export function MessagePanel({ supplier }: { supplier: Supplier }) {
  const { state, actions } = useStore()
  const draft = state.drafts[supplier.id]
  const message = getMessage(supplier, draft)
  const itemCount = Object.keys(draft?.lines ?? {}).length
  const isCustom = draft?.customMessage != null
  const phoneOk = isValidPhone(supplier.phone)
  const sentToday = state.completions[supplier.id] === todayKey()
  const [sending, setSending] = useState(false)
  const [scheduleTime, setScheduleTime] = useState('')
  const scheduled = state.scheduled.filter(
    (job) => job.supplierId === supplier.id && job.date === todayKey() && job.status !== 'sent',
  )
  const canSend = itemCount > 0 || isCustom

  function completeOrder(status: 'auto' | 'manual') {
    actions.logOrder(supplier.id, status, message)
    actions.markCompleted(supplier.id)
  }

  function sendManual() {
    window.open(waMeLink(supplier.phone, message), '_blank', 'noopener,noreferrer')
    completeOrder('manual')
    toast.success(`ההזמנה ל${supplier.name} נפתחה בוואטסאפ ונרשמה בהיסטוריה`)
  }

  async function sendAuto() {
    setSending(true)
    try {
      await sendViaApi(supplier.phone, message)
      completeOrder('auto')
      toast.success(`ההזמנה נשלחה אוטומטית ל${supplier.name}`)
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setSending(false)
    }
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
          <div className="flex gap-1">
            {isCustom && (
              <Button variant="ghost" size="xs" onClick={() => actions.setCustomMessage(supplier.id, null)}>
                <RotateCcw aria-hidden />
                אפס לרשימה
              </Button>
            )}
            <Button variant="ghost" size="xs" onClick={copy}>
              <Copy aria-hidden />
              העתק
            </Button>
          </div>
        </div>
      </div>

      {!phoneOk && (
        <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          חסר מספר טלפון תקין לספק. ערכו את פרטי הספק כדי לשלוח.
        </p>
      )}

      <div className="grid gap-2 sm:grid-cols-2">
        <Button size="lg" className="h-12 text-base" onClick={sendManual} disabled={!canSend || !phoneOk}>
          <MessageCircle aria-hidden />
          שלח בוואטסאפ
        </Button>
        <Button
          size="lg"
          variant="outline"
          className="h-12 text-base"
          onClick={sendAuto}
          disabled={!canSend || !phoneOk || sending}
        >
          {sending ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />}
          שליחה אוטומטית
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
          <Button type="submit" variant="secondary" disabled={!scheduleTime || !canSend || !phoneOk}>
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
