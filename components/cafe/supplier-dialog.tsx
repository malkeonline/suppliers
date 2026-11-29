'use client'

import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { isValidPhone } from '@/lib/order-utils'
import { useStore } from '@/lib/store'
import type { Supplier } from '@/lib/types'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  supplier?: Supplier | null
}

export function SupplierDialog({ open, onOpenChange, supplier }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        {open && <SupplierForm key={supplier?.id ?? 'new'} supplier={supplier} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function SupplierForm({ supplier, onDone }: { supplier?: Supplier | null; onDone: () => void }) {
  const { actions, setActiveSupplierId } = useStore()
  const [name, setName] = useState(supplier?.name ?? '')
  const [phone, setPhone] = useState(supplier?.phone ?? '')
  const [greeting, setGreeting] = useState(supplier?.greeting ?? 'היי, אשמח להזמין:')
  const [footer, setFooter] = useState(supplier?.footer ?? 'תודה!')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const phoneInvalid = phone.trim() !== '' && !isValidPhone(phone)

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim() || phoneInvalid) return
    const data = { name: name.trim(), phone: phone.trim(), greeting, footer }
    if (supplier) {
      actions.updateSupplier(supplier.id, data)
    } else {
      setActiveSupplierId(actions.addSupplier(data))
    }
    onDone()
  }

  function remove() {
    if (!supplier) return
    if (!confirmDelete) {
      setConfirmDelete(true)
      return
    }
    actions.deleteSupplier(supplier.id)
    setActiveSupplierId(null)
    onDone()
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle className="font-heading text-lg">{supplier ? 'עריכת ספק' : 'ספק חדש'}</DialogTitle>
        <DialogDescription>הפתיח והסיומת יופיעו בכל הודעת הזמנה לספק זה.</DialogDescription>
      </DialogHeader>

      <div className="flex flex-col gap-2">
        <Label htmlFor="sup-name">שם הספק</Label>
        <Input id="sup-name" value={name} onChange={(e) => setName(e.target.value)} required autoFocus />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="sup-phone">מספר טלפון</Label>
        <Input
          id="sup-phone"
          type="tel"
          dir="ltr"
          inputMode="tel"
          placeholder="050-1234567"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          aria-invalid={phoneInvalid}
          aria-describedby={phoneInvalid ? 'sup-phone-err' : undefined}
          className="text-end"
        />
        {phoneInvalid && (
          <p id="sup-phone-err" className="text-xs text-destructive">
            מספר לא תקין. לדוגמה: 050-1234567
          </p>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="sup-greeting">פתיח להודעה</Label>
        <Textarea id="sup-greeting" rows={2} value={greeting} onChange={(e) => setGreeting(e.target.value)} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="sup-footer">סיומת להודעה</Label>
        <Textarea id="sup-footer" rows={2} value={footer} onChange={(e) => setFooter(e.target.value)} />
      </div>

      <DialogFooter className="sm:justify-between">
        {supplier ? (
          <Button type="button" variant={confirmDelete ? 'destructive' : 'ghost'} onClick={remove}>
            <Trash2 aria-hidden />
            {confirmDelete ? 'לחצו שוב למחיקה' : 'מחק ספק'}
          </Button>
        ) : (
          <span />
        )}
        <Button type="submit" disabled={!name.trim() || phoneInvalid}>
          {supplier ? 'שמור שינויים' : 'הוסף ספק'}
        </Button>
      </DialogFooter>
    </form>
  )
}
