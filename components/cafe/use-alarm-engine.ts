'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { unlockAudio } from '@/lib/alarm-sound'
import { dueAlerts, registerServiceWorker, showSystemNotification } from '@/lib/alerts'
import { minutesOf, nowMinutes, sendViaApi, todayKey } from '@/lib/order-utils'
import { getAlertStatus, useStore } from '@/lib/store'
import type { MandatoryAlert } from '@/lib/types'

const TICK_MS = 15_000

/** Polls alerts and scheduled sends; returns the mandatory alert that should currently block the screen. */
export function useAlarmEngine() {
  const { stateRef, actions, hydrated, state } = useStore()
  const [tick, setTick] = useState(0)

  useEffect(() => {
    void registerServiceWorker()
    window.addEventListener('pointerdown', unlockAudio, { once: true })
    const timer = setInterval(() => setTick((t) => t + 1), TICK_MS)
    const onVisible = () => document.visibilityState === 'visible' && setTick((t) => t + 1)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  useEffect(() => {
    if (!hydrated) return
    const s = stateRef.current
    const now = new Date()

    for (const alert of dueAlerts(s, now)) {
      const status = getAlertStatus(s, alert.id)
      const supplier = s.suppliers.find((sup) => sup.id === alert.supplierId)
      const name = supplier?.name ?? 'ספק'

      if (!status.notified) {
        actions.patchAlertStatus(alert.id, { notified: true })
        void showSystemNotification(
          alert.mandatory ? 'התראת חובה' : 'תזכורת הזמנה',
          `ההזמנה ל${name} טרם נשלחה`,
          alert.id,
        )
        if (!alert.mandatory) {
          toast.warning(`תזכורת: ההזמנה ל${name} טרם נשלחה`)
          actions.acknowledgeAlert(alert.id)
        }
      }

      if (alert.escalate && !status.escalated && s.managerPhone) {
        actions.patchAlertStatus(alert.id, { escalated: true })
        sendViaApi(s.managerPhone, `תזכורת חובה: טרם נשלחה הזמנה ל${name} (מתוכנן ל-${alert.time}).`)
          .then(() => toast.info('נשלחה הודעת הסלמה למנהל'))
          .catch((err: Error) => toast.error(`הסלמה למנהל נכשלה: ${err.message}`))
      }
    }

    const today = todayKey(now)
    for (const job of s.scheduled) {
      if (job.status !== 'pending') continue
      if (job.date < today) {
        actions.setScheduledStatus(job.id, 'failed')
        continue
      }
      if (job.date !== today || nowMinutes(now) < minutesOf(job.time)) continue
      const supplier = s.suppliers.find((sup) => sup.id === job.supplierId)
      if (!supplier) {
        actions.cancelScheduled(job.id)
        continue
      }
      actions.setScheduledStatus(job.id, 'sending')
      sendViaApi(supplier.phone, job.message)
        .then(() => {
          actions.setScheduledStatus(job.id, 'sent')
          actions.logOrder(supplier.id, 'auto', job.message)
          actions.markCompleted(supplier.id)
          toast.success(`ההזמנה המתוזמנת נשלחה ל${supplier.name}`)
        })
        .catch((err: Error) => {
          actions.setScheduledStatus(job.id, 'failed')
          toast.error(`שליחה מתוזמנת ל${supplier.name} נכשלה: ${err.message}`)
        })
    }
  }, [tick, hydrated, actions, stateRef])

  const active: MandatoryAlert | undefined = hydrated
    ? dueAlerts(state).find((a) => a.mandatory)
    : undefined
  return active
}
