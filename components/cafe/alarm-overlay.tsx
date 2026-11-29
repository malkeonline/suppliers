'use client'

import { useEffect } from 'react'
import { AlarmClock, Check, Clock, Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { playChime } from '@/lib/alarm-sound'
import { MAX_SNOOZES } from '@/lib/alerts'
import { getAlertStatus, useStore } from '@/lib/store'
import type { MandatoryAlert } from '@/lib/types'

export function AlarmOverlay({ alert }: { alert: MandatoryAlert }) {
  const { state, actions, setActiveSupplierId } = useStore()
  const supplier = state.suppliers.find((s) => s.id === alert.supplierId)
  const status = getAlertStatus(state, alert.id)
  const snoozesLeft = MAX_SNOOZES - status.snoozeCount

  useEffect(() => {
    playChime()
    const timer = setInterval(playChime, 2600)
    return () => clearInterval(timer)
  }, [alert.id])

  function placeOrder() {
    actions.acknowledgeAlert(alert.id)
    setActiveSupplierId(alert.supplierId)
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'smooth' }))
  }

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="alarm-title"
      aria-describedby="alarm-desc"
      className="fixed inset-0 z-[100] flex items-end justify-center bg-foreground/70 p-4 backdrop-blur-sm sm:items-center"
    >
      <div className="flex w-full max-w-md animate-in flex-col gap-5 rounded-2xl bg-card p-6 shadow-2xl fade-in zoom-in-95">
        <div className="flex items-center gap-4">
          <span className="relative flex size-14 shrink-0 items-center justify-center rounded-full bg-destructive text-destructive-foreground">
            <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-destructive/50" />
            <AlarmClock className="relative size-7" aria-hidden />
          </span>
          <div className="flex flex-col gap-1">
            <p className="text-xs font-semibold tracking-wide text-destructive">התראת חובה · {alert.time}</p>
            <h2 id="alarm-title" className="font-heading text-xl font-bold text-balance">
              {alert.title || `הזמנה מ${supplier?.name ?? 'ספק'}`}
            </h2>
          </div>
        </div>

        <p id="alarm-desc" className="leading-relaxed text-muted-foreground">
          ההזמנה ל<strong className="text-foreground">{supplier?.name ?? 'ספק'}</strong> טרם נשלחה היום. ההתראה תמשיך
          לצלצל עד שההזמנה תצא.
        </p>

        <div className="flex flex-col gap-2">
          <Button size="lg" className="h-12 text-base" onClick={placeOrder} autoFocus>
            <Send aria-hidden />
            בצע הזמנה עכשיו
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button
              size="lg"
              variant="outline"
              className="h-11"
              disabled={snoozesLeft <= 0}
              onClick={() => actions.snoozeAlert(alert.id)}
            >
              <Clock aria-hidden />
              {snoozesLeft > 0 ? `נודניק 10 דק׳ (${snoozesLeft})` : 'אין עוד נודניק'}
            </Button>
            <Button size="lg" variant="ghost" className="h-11" onClick={() => actions.acknowledgeAlert(alert.id)}>
              <Check aria-hidden />
              אישור
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
