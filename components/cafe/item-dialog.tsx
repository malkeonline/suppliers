'use client'

import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getCategories } from '@/lib/order-utils'
import { useStore } from '@/lib/store'
import type { Item, Supplier } from '@/lib/types'

export const COMMON_UNITS = ['יח׳', 'ק״ג', 'ארגז', 'שישייה', 'קופסה', 'קרטון', 'תבנית', 'שרוול', 'כיכר']

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  supplier: Supplier
  item?: Item | null
  defaultCategory?: string
}

export function ItemDialog({ open, onOpenChange, supplier, item, defaultCategory }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        {open && (
          <ItemForm
            key={item?.id ?? 'new'}
            supplier={supplier}
            item={item}
            defaultCategory={defaultCategory}
            onDone={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function ItemForm({
  supplier,
  item,
  defaultCategory,
  onDone,
}: {
  supplier: Supplier
  item?: Item | null
  defaultCategory?: string
  onDone: () => void
}) {
  const { actions } = useStore()
  const categories = getCategories(supplier)
  const [name, setName] = useState(item?.name ?? '')
  const [category, setCategory] = useState(item?.category ?? defaultCategory ?? categories[0] ?? '')
  const [unit, setUnit] = useState(item?.unit ?? 'יח׳')
  const [defaultQty, setDefaultQty] = useState(item?.defaultQty ?? 1)
  const [isDefault, setIsDefault] = useState(item?.isDefault ?? false)

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    const data = {
      name: name.trim(),
      category: category.trim() || 'כללי',
      unit: unit.trim() || 'יח׳',
      defaultQty: Math.max(1, Number(defaultQty) || 1),
      isDefault,
    }
    if (item) actions.updateItem(supplier.id, item.id, data)
    else actions.addItem(supplier.id, data)
    onDone()
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle className="font-heading text-lg">{item ? 'עריכת מצרך' : `מצרך חדש · ${supplier.name}`}</DialogTitle>
      </DialogHeader>

      <div className="flex flex-col gap-2">
        <Label htmlFor="item-name">שם המצרך</Label>
        <Input id="item-name" value={name} onChange={(e) => setName(e.target.value)} required autoFocus />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="item-cat">קטגוריה</Label>
        <Input
          id="item-cat"
          list="item-cat-list"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          placeholder="בחרו או הקלידו קטגוריה חדשה"
        />
        <datalist id="item-cat-list">
          {categories.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor="item-unit">יחידת ברירת מחדל</Label>
          <Input id="item-unit" list="item-unit-list" value={unit} onChange={(e) => setUnit(e.target.value)} />
          <datalist id="item-unit-list">
            {COMMON_UNITS.map((u) => (
              <option key={u} value={u} />
            ))}
          </datalist>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="item-qty">כמות קבועה</Label>
          <Input
            id="item-qty"
            type="number"
            min={1}
            inputMode="numeric"
            value={defaultQty}
            onChange={(e) => setDefaultQty(Number(e.target.value))}
          />
        </div>
      </div>

      <Label className="flex items-center gap-3 rounded-lg border bg-muted/60 p-3 font-normal">
        <Checkbox checked={isDefault} onCheckedChange={(v) => setIsDefault(Boolean(v))} />
        כלול בהזמנה קבועה
      </Label>

      <DialogFooter className="sm:justify-between">
        {item ? (
          <Button
            type="button"
            variant="ghost"
            className="text-destructive"
            onClick={() => {
              actions.deleteItem(supplier.id, item.id)
              onDone()
            }}
          >
            <Trash2 aria-hidden />
            מחק מצרך
          </Button>
        ) : (
          <span />
        )}
        <Button type="submit" disabled={!name.trim()}>
          {item ? 'שמור' : 'הוסף לרשימה'}
        </Button>
      </DialogFooter>
    </form>
  )
}
