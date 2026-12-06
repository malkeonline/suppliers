'use client'

import { useState } from 'react'
import { RotateCcw, ScanFace } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { describeError, disableFaceLock, enableFaceLock } from '@/lib/biometric'
import { useStore } from '@/lib/store'
import { useAppLock } from './onboarding-gate'
import { PushPanel } from './push-panel'

export function SettingsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { faceLockEnabled, setLockMode } = useAppLock()
  const { actions, setActiveSupplierId } = useStore()
  const [busy, setBusy] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)

  const toggle = async (enabled: boolean) => {
    if (!enabled) {
      disableFaceLock()
      setLockMode('none')
      toast.success('נעילת זיהוי פנים כובתה')
      return
    }
    setBusy(true)
    try {
      await enableFaceLock()
      setLockMode('faceid')
      toast.success('נעילת זיהוי פנים הופעלה')
    } catch (e) {
      toast.error(describeError(e))
    } finally {
      setBusy(false)
    }
  }

  const reset = () => {
    actions.resetAll()
    setActiveSupplierId(null)
    setConfirmReset(false)
    onOpenChange(false)
    toast.success('הרשימות אופסו לברירת המחדל')
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) setConfirmReset(false)
        onOpenChange(o)
      }}
    >
      <DialogContent dir="rtl" className="max-h-[90dvh] overflow-y-auto sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>הגדרות</DialogTitle>
          <DialogDescription>אבטחה וניהול נתונים במכשיר הזה.</DialogDescription>
        </DialogHeader>
        <div className="flex items-center gap-3 rounded-xl border bg-card p-4">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <ScanFace className="size-5" aria-hidden />
          </span>
          <div className="flex min-w-0 flex-1 flex-col">
            <Label htmlFor="face-lock" className="text-base">
              נעילת זיהוי פנים
            </Label>
            <span className="text-sm text-muted-foreground">
              {busy ? 'ממתין לזיהוי...' : faceLockEnabled ? 'פעיל' : 'כבוי'}
            </span>
          </div>
          <Switch id="face-lock" checked={faceLockEnabled} onCheckedChange={toggle} disabled={busy} />
        </div>

        <PushPanel />

        <section aria-labelledby="reset-title" className="flex flex-col gap-3 rounded-xl border bg-card p-4">
          <div className="flex flex-col gap-1">
            <h3 id="reset-title" className="text-base font-medium">
              איפוס נתונים לברירת מחדל
            </h3>
            <p className="text-sm leading-relaxed text-muted-foreground">
              מוחק את כל השינויים, הטיוטות וההיסטוריה, וטוען מחדש את הספקים: כהן, ירקן, רהט, מחלבה, מאפייה, חד-פעמי.
            </p>
          </div>
          {confirmReset ? (
            <div className="flex flex-col gap-2" role="alert">
              <p className="text-sm font-medium text-destructive">בטוחים? אי אפשר לבטל פעולה זו.</p>
              <div className="flex gap-2">
                <Button variant="destructive" className="flex-1" onClick={reset}>
                  כן, אפס הכל
                </Button>
                <Button variant="outline" className="flex-1" onClick={() => setConfirmReset(false)}>
                  ביטול
                </Button>
              </div>
            </div>
          ) : (
            <Button variant="outline" onClick={() => setConfirmReset(true)}>
              <RotateCcw aria-hidden />
              אפס רשימות לברירת מחדל
            </Button>
          )}
        </section>
      </DialogContent>
    </Dialog>
  )
}
