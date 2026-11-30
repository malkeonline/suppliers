'use client'

import { useState } from 'react'
import { Check, ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { categoryOf, getCategories } from '@/lib/order-utils'
import { useStore } from '@/lib/store'
import type { Supplier } from '@/lib/types'

export const ALL_CATEGORIES = '__all__'

type Props = {
  supplier: Supplier
  selected: string
  onSelect: (category: string) => void
  editMode: boolean
  onEditModeChange: (editMode: boolean) => void
}

const chip =
  'flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50'

export function CategoryBar({ supplier, selected, onSelect, editMode, onEditModeChange }: Props) {
  const { actions } = useStore()
  const categories = getCategories(supplier)
  const counts = new Map<string, number>()
  for (const item of supplier.items) counts.set(categoryOf(item), (counts.get(categoryOf(item)) ?? 0) + 1)

  return (
    <div className="border-b bg-card">
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-2">
        <ul
          aria-label="קטגוריות"
          className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-1 [scrollbar-width:none]"
        >
          {!editMode && (
            <li className="shrink-0">
              <CategoryChip
                label="הכל"
                count={supplier.items.length}
                active={selected === ALL_CATEGORIES}
                onClick={() => onSelect(ALL_CATEGORIES)}
              />
            </li>
          )}
          {categories.map((category, index) =>
            editMode ? (
              <li key={category} className="shrink-0">
                <EditableCategory
                  name={category}
                  count={counts.get(category) ?? 0}
                  isFirst={index === 0}
                  isLast={index === categories.length - 1}
                  onRename={(to) => {
                    if (categories.includes(to.trim()) && to.trim() !== category) {
                      toast.error('קטגוריה בשם הזה כבר קיימת')
                      return
                    }
                    actions.renameCategory(supplier.id, category, to)
                    if (selected === category) onSelect(to.trim())
                  }}
                  onMove={(offset) => actions.moveCategory(supplier.id, category, offset)}
                  onDelete={() => actions.deleteCategory(supplier.id, category)}
                />
              </li>
            ) : (
              <li key={category} className="shrink-0">
                <CategoryChip
                  label={category}
                  count={counts.get(category) ?? 0}
                  active={selected === category}
                  onClick={() => onSelect(category)}
                />
              </li>
            ),
          )}
          {editMode && (
            <li className="shrink-0">
              <NewCategory
                onAdd={(name) => {
                  if (categories.includes(name)) {
                    toast.error('קטגוריה בשם הזה כבר קיימת')
                    return false
                  }
                  actions.addCategory(supplier.id, name)
                  return true
                }}
              />
            </li>
          )}
        </ul>
        <Button
          variant={editMode ? 'default' : 'outline'}
          size="sm"
          className="shrink-0"
          aria-pressed={editMode}
          onClick={() => onEditModeChange(!editMode)}
        >
          {editMode ? <Check aria-hidden /> : <Pencil aria-hidden />}
          {editMode ? 'סיום' : 'ערוך קטגוריות'}
        </Button>
      </div>
    </div>
  )
}

function CategoryChip({
  label,
  count,
  active,
  onClick,
}: {
  label: string
  count: number
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        chip,
        active ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground hover:bg-secondary',
      )}
    >
      {label}
      <span className={cn('text-xs', active ? 'text-primary-foreground/75' : 'text-muted-foreground')}>{count}</span>
    </button>
  )
}

function EditableCategory({
  name,
  count,
  isFirst,
  isLast,
  onRename,
  onMove,
  onDelete,
}: {
  name: string
  count: number
  isFirst: boolean
  isLast: boolean
  onRename: (to: string) => void
  onMove: (offset: -1 | 1) => void
  onDelete: () => void
}) {
  const [value, setValue] = useState(name)

  const commit = () => {
    if (value.trim() && value.trim() !== name) onRename(value)
    setValue(name)
  }

  return (
    <div className="flex h-10 items-center gap-0.5 rounded-full border bg-background ps-1 pe-1">
      <Button
        variant="ghost"
        size="icon-sm"
        className="rounded-full"
        aria-label={`הזז את ${name} ימינה`}
        disabled={isFirst}
        onClick={() => onMove(-1)}
      >
        <ChevronRight aria-hidden />
      </Button>
      <Input
        aria-label={`שם הקטגוריה ${name}`}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229) e.currentTarget.blur()
          if (e.key === 'Escape') {
            setValue(name)
            e.currentTarget.blur()
          }
        }}
        style={{ width: `${Math.max(value.length, 4) + 2}ch` }}
        className="h-8 max-w-48 border-0 px-1 text-center text-sm shadow-none focus-visible:ring-2"
      />
      <span className="px-1 text-xs text-muted-foreground">{count}</span>
      {count === 0 && (
        <Button
          variant="ghost"
          size="icon-sm"
          className="rounded-full text-destructive hover:text-destructive"
          aria-label={`מחק קטגוריה ${name}`}
          onClick={onDelete}
        >
          <Trash2 aria-hidden />
        </Button>
      )}
      <Button
        variant="ghost"
        size="icon-sm"
        className="rounded-full"
        aria-label={`הזז את ${name} שמאלה`}
        disabled={isLast}
        onClick={() => onMove(1)}
      >
        <ChevronLeft aria-hidden />
      </Button>
    </div>
  )
}

function NewCategory({ onAdd }: { onAdd: (name: string) => boolean }) {
  const [adding, setAdding] = useState(false)
  const [value, setValue] = useState('')

  if (!adding) {
    return (
      <button
        type="button"
        onClick={() => setAdding(true)}
        className={cn(chip, 'border border-dashed border-primary/50 text-primary hover:bg-primary/10')}
      >
        <Plus className="size-4" aria-hidden />
        קטגוריה חדשה
      </button>
    )
  }

  const submit = () => {
    const name = value.trim()
    if (name && !onAdd(name)) return
    setValue('')
    setAdding(false)
  }

  return (
    <form
      className="flex h-10 items-center gap-1 rounded-full border border-primary/50 bg-background ps-3 pe-1"
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      <Input
        autoFocus
        aria-label="שם קטגוריה חדשה"
        placeholder="שם קטגוריה"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={submit}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            setValue('')
            setAdding(false)
          }
        }}
        className="h-8 w-32 border-0 px-1 text-sm shadow-none focus-visible:ring-2"
      />
      <Button type="submit" size="icon-sm" className="rounded-full" aria-label="הוסף קטגוריה">
        <Check aria-hidden />
      </Button>
    </form>
  )
}
