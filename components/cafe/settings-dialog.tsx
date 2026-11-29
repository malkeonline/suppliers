'use client'

import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getPin, isValidPin, PIN_LENGTH, savePin } from '@/lib/pin'

export function SettingsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent dir="rtl" className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>הגדרות</DialogTitle>
          <DialogDescription>שנה קוד גישה בן {PIN_LENGTH} ספרות לכניסה לאפליקציה.</DialogDescription>
        </DialogHeader>
        {open && <ChangePinForm onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function ChangePinForm({ onDone }: { onDone: () => void }) {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (current !== getPin()) return setError('הקוד הנוכחי שגוי')
    if (!isValidPin(next)) return setError(`הקוד החדש חייב להכיל ${PIN_LENGTH} ספרות`)
    if (next !== confirm) return setError('הקודים החדשים אינם תואמים')
    savePin(next)
    toast.success('קוד הגישה עודכן')
    onDone()
  }

  const digitsOnly = (v: string) => v.replace(/\D/g, '').slice(0, PIN_LENGTH)

  const fields = [
    { id: 'pin-current', label: 'קוד נוכחי', value: current, set: setCurrent },
    { id: 'pin-new', label: 'קוד חדש', value: next, set: setNext },
    { id: 'pin-confirm', label: 'אימות קוד חדש', value: confirm, set: setConfirm },
  ]

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      {fields.map((f) => (
        <div key={f.id} className="flex flex-col gap-1.5">
          <Label htmlFor={f.id}>{f.label}</Label>
          <Input
            id={f.id}
            type="password"
            inputMode="numeric"
            autoComplete="off"
            dir="ltr"
            maxLength={PIN_LENGTH}
            value={f.value}
            onChange={(e) => {
              f.set(digitsOnly(e.target.value))
              setError('')
            }}
            className="h-11 text-center text-lg tracking-[0.5em]"
          />
        </div>
      ))}
      <p role="alert" className="min-h-5 text-sm font-medium text-destructive">
        {error}
      </p>
      <DialogFooter>
        <Button type="submit" size="lg" className="h-11 w-full">
          שנה קוד גישה
        </Button>
      </DialogFooter>
    </form>
  )
}
