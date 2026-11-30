'use client'

import { useState } from 'react'
import { ChevronDown, ChevronUp, Eraser, Minus, Pencil, Plus, Star } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { categoryOf, getCategories, groupSupplierItems } from '@/lib/order-utils'
import { useStore } from '@/lib/store'
import type { DraftLine, Item, Supplier } from '@/lib/types'
import { ALL_CATEGORIES } from './category-bar'
import { COMMON_UNITS, ItemDialog } from './item-dialog'

export function Checklist({
  supplier,
  category = ALL_CATEGORIES,
  editMode = false,
}: {
  supplier: Supplier
  category?: string
  editMode?: boolean
}) {
  const { state, actions } = useStore()
  const lines = state.drafts[supplier.id]?.lines ?? {}
  const [editing, setEditing] = useState<{ item: Item | null; category?: string } | null>(null)
  const selectedCount = Object.keys(lines).length
  const allCategories = getCategories(supplier)
  const groups = groupSupplierItems(supplier).filter(
    ([name, items]) => (category === ALL_CATEGORIES || name === category) && (editMode || items.length > 0),
  )

  return (
    <section aria-labelledby="checklist-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="checklist-title" className="font-heading text-lg font-semibold">
          רשימת מצרכים
          <span className="ms-2 text-sm font-normal text-muted-foreground">
            {selectedCount > 0 ? `${selectedCount} נבחרו` : `${supplier.items.length} פריטים`}
          </span>
        </h2>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => actions.loadDefaults(supplier.id)}>
            <Star aria-hidden />
            טען הזמנה קבועה
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => actions.clearDraft(supplier.id)}
            disabled={selectedCount === 0}
          >
            <Eraser aria-hidden />
            נקה
          </Button>
          <Button variant="outline" size="sm" onClick={() => setEditing({ item: null })}>
            <Plus aria-hidden />
            מצרך
          </Button>
        </div>
      </div>

      {supplier.items.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed bg-card p-8 text-center">
          <p className="text-muted-foreground">עדיין אין מצרכים לספק הזה.</p>
          <Button onClick={() => setEditing({ item: null })}>
            <Plus aria-hidden />
            הוסיפו מצרך ראשון
          </Button>
        </div>
      )}

      {groups.map(([category, items]) => (
        <div key={category} className="overflow-hidden rounded-xl border bg-card">
          <div className="flex items-center justify-between border-b bg-muted/60 px-4 py-2">
            <h3 className="text-sm font-semibold text-secondary-foreground">{category}</h3>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`הוסף מצרך לקטגוריה ${category}`}
              onClick={() => setEditing({ item: null, category })}
            >
              <Plus aria-hidden />
            </Button>
          </div>
          {items.length === 0 && <p className="px-4 py-4 text-sm text-muted-foreground">אין מצרכים בקטגוריה הזו.</p>}
          <ul className="divide-y">
            {items.map((item, index) =>
              editMode ? (
                <EditItemRow
                  key={item.id}
                  item={item}
                  category={category}
                  categories={allCategories}
                  isFirst={index === 0}
                  isLast={index === items.length - 1}
                  onMove={(offset) => actions.moveItem(supplier.id, item.id, offset)}
                  onCategoryChange={(next) => actions.setItemCategory(supplier.id, item.id, next)}
                  onEdit={() => setEditing({ item })}
                />
              ) : (
                <ItemRow
                  key={item.id}
                  item={item}
                  line={lines[item.id]}
                  onToggle={() => actions.toggleItem(supplier.id, item)}
                  onPatch={(patch) => actions.patchLine(supplier.id, item.id, patch)}
                  onEdit={() => setEditing({ item })}
                />
              ),
            )}
          </ul>
        </div>
      ))}

      <ItemDialog
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        supplier={supplier}
        item={editing?.item}
        defaultCategory={editing?.category}
      />
    </section>
  )
}

function EditItemRow({
  item,
  categories,
  isFirst,
  isLast,
  onMove,
  onCategoryChange,
  onEdit,
}: {
  item: Item
  category: string
  categories: string[]
  isFirst: boolean
  isLast: boolean
  onMove: (offset: -1 | 1) => void
  onCategoryChange: (category: string) => void
  onEdit: () => void
}) {
  return (
    <li className="flex flex-wrap items-center gap-2 px-4 py-2.5">
      <div className="flex flex-col">
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={`הזז את ${item.name} למעלה`}
          disabled={isFirst}
          onClick={() => onMove(-1)}
        >
          <ChevronUp aria-hidden />
        </Button>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={`הזז את ${item.name} למטה`}
          disabled={isLast}
          onClick={() => onMove(1)}
        >
          <ChevronDown aria-hidden />
        </Button>
      </div>
      <span className="min-w-0 flex-1 truncate">{item.name}</span>
      <select
        aria-label={`קטגוריה של ${item.name}`}
        value={categoryOf(item)}
        onChange={(e) => onCategoryChange(e.target.value)}
        className="h-9 max-w-40 rounded-lg border bg-card px-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {categories.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>
      <Button variant="ghost" size="icon-sm" aria-label={`ערוך ${item.name}`} onClick={onEdit}>
        <Pencil aria-hidden />
      </Button>
    </li>
  )
}

function ItemRow({
  item,
  line,
  onToggle,
  onPatch,
  onEdit,
}: {
  item: Item
  line?: DraftLine
  onToggle: () => void
  onPatch: (patch: Partial<DraftLine>) => void
  onEdit: () => void
}) {
  const selected = Boolean(line)
  const checkboxId = `item-${item.id}`
  const units = COMMON_UNITS.includes(item.unit) ? COMMON_UNITS : [item.unit, ...COMMON_UNITS]
  const unitOptions = line && !units.includes(line.unit) ? [line.unit, ...units] : units

  return (
    <li className={cn('flex flex-col gap-3 px-4 py-3 transition-colors', selected && 'bg-secondary/70')}>
      <div className="flex items-center gap-3">
        <Checkbox id={checkboxId} checked={selected} onCheckedChange={onToggle} className="size-5" />
        <label htmlFor={checkboxId} className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 py-1">
          <span className={cn('truncate', selected && 'font-medium')}>{item.name}</span>
          {item.isDefault && (
            <Star aria-label="בהזמנה קבועה" className="size-3.5 shrink-0 fill-accent text-accent-foreground" />
          )}
        </label>
        {!selected && (
          <span className="shrink-0 text-xs text-muted-foreground">
            {item.defaultQty} {item.unit}
          </span>
        )}
        <Button variant="ghost" size="icon-sm" aria-label={`ערוך ${item.name}`} onClick={onEdit}>
          <Pencil aria-hidden />
        </Button>
      </div>

      {line && (
        <div className="flex flex-wrap items-center gap-2 ps-8">
          <div className="flex items-center rounded-lg border bg-card">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="הפחת כמות"
              onClick={() => onPatch({ qty: Math.max(0.5, line.qty - 1) })}
            >
              <Minus aria-hidden />
            </Button>
            <Input
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              aria-label={`כמות ${item.name}`}
              value={line.qty}
              onChange={(e) => onPatch({ qty: Number(e.target.value) })}
              className="h-8 w-14 border-0 px-1 text-center shadow-none focus-visible:ring-0"
            />
            <Button variant="ghost" size="icon-sm" aria-label="הוסף כמות" onClick={() => onPatch({ qty: line.qty + 1 })}>
              <Plus aria-hidden />
            </Button>
          </div>
          <select
            aria-label={`יחידה ${item.name}`}
            value={line.unit}
            onChange={(e) => onPatch({ unit: e.target.value })}
            className="h-9 rounded-lg border bg-card px-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {unitOptions.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
          <Input
            aria-label={`הערה ל${item.name}`}
            placeholder="הערה (לא חובה)"
            value={line.note}
            onChange={(e) => onPatch({ note: e.target.value })}
            className="h-9 min-w-32 flex-1"
          />
        </div>
      )}
    </li>
  )
}
