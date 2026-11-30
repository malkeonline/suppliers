'use client'

import { useState } from 'react'
import { ScanFace } from 'lucide-react'
import { toast } from 'sonner'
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
import { useAppLock } from './onboarding-gate'

export function SettingsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { faceLockEnabled, setLockMode } = useAppLock()
  const [busy, setBusy] = useState(false)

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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent dir="rtl" className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>הגדרות</DialogTitle>
          <DialogDescription>אבטחת הכניסה לאפליקציה במכשיר הזה.</DialogDescription>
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
      </DialogContent>
    </Dialog>
  )
}
