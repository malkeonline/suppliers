'use client'

import { useCallback, useEffect, useState } from 'react'
import { BellRing, Check, Copy, KeyRound, Send } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { enablePush, getCurrentSubscription, isStandalone, pushSupported, sendTestPush, VAPID_PUBLIC_KEY } from '@/lib/push-client'

type Tone = 'ok' | 'warn' | 'bad'

function StatusRow({ label, value, tone }: { label: string; value: string; tone: Tone }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span
        className={cn(
          'rounded-full px-2 py-0.5 text-end text-xs font-medium leading-relaxed',
          tone === 'ok' && 'bg-primary/10 text-primary',
          tone === 'warn' && 'bg-muted text-foreground',
          tone === 'bad' && 'bg-destructive/10 text-destructive',
        )}
      >
        {value}
      </span>
    </div>
  )
}

function CopyField({ name, value }: { name: string; value: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="flex flex-col gap-1">
      <span className="font-mono text-xs text-muted-foreground" dir="ltr">
        {name}
      </span>
      <div className="flex items-center gap-2">
        <code className="min-w-0 flex-1 truncate rounded-md bg-muted px-2 py-1.5 font-mono text-xs" dir="ltr">
          {value}
        </code>
        <Button
          size="icon-sm"
          variant="outline"
          aria-label={`העתק ${name}`}
          onClick={async () => {
            await navigator.clipboard.writeText(value)
            setCopied(true)
            setTimeout(() => setCopied(false), 1500)
          }}
        >
          {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
        </Button>
      </div>
    </div>
  )
}

export function PushPanel() {
  const [standalone, setStandalone] = useState(false)
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>('default')
  const [subscribed, setSubscribed] = useState(false)
  const [busy, setBusy] = useState<'enable' | 'test' | 'vapid' | null>(null)
  const [keys, setKeys] = useState<{ NEXT_PUBLIC_VAPID_PUBLIC_KEY: string; VAPID_PRIVATE_KEY: string } | null>(null)

  const refresh = useCallback(async () => {
    setStandalone(isStandalone())
    setPermission(pushSupported() ? Notification.permission : 'unsupported')
    setSubscribed(Boolean(await getCurrentSubscription()))
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  const enable = async () => {
    setBusy('enable')
    try {
      await enablePush()
      toast.success('ההתראות הופעלו במכשיר הזה')
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setBusy(null)
      refresh()
    }
  }

  const test = async () => {
    setBusy('test')
    toast.info('ההתראה תישלח בעוד 10 שניות. סגרו את המסך עכשיו.')
    try {
      const res = await sendTestPush(10)
      toast.success(`התראת ניסיון נשלחה ל-${res.sent} מכשירים`)
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setBusy(null)
    }
  }

  const generateKeys = async () => {
    setBusy('vapid')
    try {
      const res = await fetch('/api/push/vapid', { cache: 'no-store' })
      setKeys(await res.json())
    } catch {
      toast.error('יצירת המפתחות נכשלה')
    } finally {
      setBusy(null)
    }
  }

  const permissionView: Record<string, [string, Tone]> = {
    granted: ['מאושר ✓', 'ok'],
    default: ['ממתין לאישור', 'warn'],
    denied: ['חסום בהגדרות המכשיר', 'bad'],
    unsupported: ['לא נתמך בדפדפן', 'bad'],
  }
  const [permissionLabel, permissionTone] = permissionView[permission]

  return (
    <section aria-labelledby="push-title" className="flex flex-col gap-3 rounded-xl border bg-card p-4">
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <BellRing className="size-5" aria-hidden />
        </span>
        <h3 id="push-title" className="text-base font-medium">
          הגדרות התראות Push
        </h3>
      </div>

      <div className="flex flex-col gap-2">
        <StatusRow
          label="מצב התקנה (PWA)"
          value={standalone ? 'מותקן במסך הבית ✓' : 'פתוח בדפדפן (חובה להוסיף למסך הבית באייפון)'}
          tone={standalone ? 'ok' : 'warn'}
        />
        <StatusRow label="הרשאת התראות" value={permissionLabel} tone={permissionTone} />
        <StatusRow
          label="סטטוס רישום Push"
          value={subscribed ? 'מחובר לשרת ומוכן לקבלת התראות ✓' : 'לא רשום'}
          tone={subscribed ? 'ok' : 'warn'}
        />
      </div>

      {!VAPID_PUBLIC_KEY && (
        <p className="text-sm leading-relaxed text-destructive">
          חסרים מפתחות VAPID. צרו אותם למטה והוסיפו אותם ל-Vars בהגדרות הפרויקט.
        </p>
      )}

      <div className="flex flex-col gap-2">
        <Button onClick={enable} disabled={busy !== null}>
          <BellRing aria-hidden />
          {busy === 'enable' ? 'מפעיל...' : 'אשר והפעל התראות עכשיו'}
        </Button>
        <Button variant="outline" onClick={test} disabled={busy !== null || !subscribed}>
          <Send aria-hidden />
          {busy === 'test' ? 'ממתין 10 שניות...' : 'שלח התראת ניסיון בעוד 10 שניות (סגור מסך לבדיקה)'}
        </Button>
        <Button variant="ghost" onClick={generateKeys} disabled={busy !== null}>
          <KeyRound aria-hidden />
          מחולל מפתחות VAPID
        </Button>
      </div>

      {keys && (
        <div className="flex flex-col gap-3 rounded-lg border p-3">
          <CopyField name="NEXT_PUBLIC_VAPID_PUBLIC_KEY" value={keys.NEXT_PUBLIC_VAPID_PUBLIC_KEY} />
          <CopyField name="VAPID_PRIVATE_KEY" value={keys.VAPID_PRIVATE_KEY} />
          <p className="text-xs leading-relaxed text-muted-foreground">
            הוסיפו את שני הערכים ל-Vars. החלפת מפתחות מנתקת מכשירים רשומים, ויש להפעיל בהם התראות מחדש.
          </p>
        </div>
      )}
    </section>
  )
}
