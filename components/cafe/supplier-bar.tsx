'use client'

import { useState } from 'react'
import { Check, ChevronLeft, ChevronRight, Pencil, Plus, Settings2, Star, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { todayKey } from '@/lib/order-utils'
import { useStore } from '@/lib/store'
import type { Supplier } from '@/lib/types'

type Props = {
  activeId: string | null
  editMode: boolean
  onEditModeChange: (editMode: boolean) => void
  onAdd: () => void
  onEdit: (supplierId: string) => void
}

const pillAction =
  'flex size-7 items-center justify-center rounded-full outline-none transition-colors hover:bg-primary-foreground/20 focus-visible:ring-2 focus-visible:ring-accent disabled:pointer-events-none disabled:opacity-30'

export function SupplierBar({ activeId, editMode, onEditModeChange, onAdd, onEdit }: Props) {
  const { state, actions, setActiveSupplierId } = useStore()
  const [pendingDelete, setPendingDelete] = useState<Supplier | null>(null)
  const today = todayKey()
  const last = state.suppliers.length - 1

  function confirmDelete() {
    if (!pendingDelete) return
    actions.deleteSupplier(pendingDelete.id)
    if (pendingDelete.id === activeId) setActiveSupplierId(null)
    setPendingDelete(null)
  }

  return (
    <nav aria-label="ספקים" className="mx-auto max-w-6xl">
      <ul className="flex items-center gap-1.5 overflow-x-auto px-4 pb-3 [scrollbar-width:none]">
        {state.suppliers.map((s, index) => {
          const active = s.id === activeId
          const done = state.completions[s.id] === today
          const isDefault = state.defaultSupplierId === s.id

          if (editMode) {
            return (
              <li
                key={s.id}
                className={cn(
                  'flex h-10 shrink-0 items-center gap-0.5 rounded-full ps-1 pe-3 text-sm font-medium',
                  active ? 'bg-primary-foreground text-primary' : 'bg-primary-foreground/10 text-primary-foreground',
                )}
              >
                <button
                  type="button"
                  className={pillAction}
                  onClick={() => actions.moveSupplier(s.id, -1)}
                  disabled={index === 0}
                  aria-label={`הזז את ${s.name} ימינה`}
                  title="הזז ימינה"
                >
                  <ChevronRight className="size-4" aria-hidden />
                </button>
                <button
                  type="button"
                  className="max-w-32 truncate px-1 outline-none focus-visible:underline"
                  onClick={() => setActiveSupplierId(s.id)}
                  aria-current={active ? 'page' : undefined}
                >
                  {s.name}
                </button>
                <button
                  type="button"
                  className={pillAction}
                  onClick={() => actions.moveSupplier(s.id, 1)}
                  disabled={index === last}
                  aria-label={`הזז את ${s.name} שמאלה`}
                  title="הזז שמאלה"
                >
                  <ChevronLeft className="size-4" aria-hidden />
                </button>
                <span className="mx-1 h-4 w-px bg-current opacity-25" aria-hidden />
                <button
                  type="button"
                  className={pillAction}
                  onClick={() => actions.toggleDefaultSupplier(s.id)}
                  aria-pressed={isDefault}
                  aria-label={isDefault ? `בטל את ${s.name} כספק ברירת מחדל` : `קבע את ${s.name} כספק ברירת מחדל`}
                  title={isDefault ? 'ספק ברירת מחדל' : 'קבע כברירת מחדל'}
                >
                  <Star className={cn('size-4', isDefault && 'fill-accent text-accent')} aria-hidden />
                </button>
                <button
                  type="button"
                  className={pillAction}
                  onClick={() => onEdit(s.id)}
                  aria-label={`ערוך את ${s.name}`}
                  title="ערוך"
                >
                  <Pencil className="size-3.5" aria-hidden />
                </button>
                <button
                  type="button"
                  className={cn(pillAction, 'hover:text-destructive')}
                  onClick={() => setPendingDelete(s)}
                  aria-label={`מחק את ${s.name}`}
                  title="מחק"
                >
                  <Trash2 className="size-3.5" aria-hidden />
                </button>
              </li>
            )
          }

          return (
            <li key={s.id} className="shrink-0">
              <button
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => setActiveSupplierId(s.id)}
                className={cn(
                  'flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-accent',
                  active
                    ? 'bg-primary-foreground text-primary'
                    : 'bg-primary-foreground/10 text-primary-foreground hover:bg-primary-foreground/20',
                )}
              >
                {isDefault && <Star className="size-3 fill-accent text-accent" aria-label="ברירת מחדל" />}
                {s.name}
                {done && <span aria-label="נשלח היום" className="size-2 rounded-full bg-accent" />}
              </button>
            </li>
          )
        })}

        <li className="shrink-0">
          <button
            type="button"
            onClick={onAdd}
            className="flex h-9 items-center gap-1 rounded-full border border-dashed border-primary-foreground/40 px-3 text-sm text-primary-foreground/90 outline-none hover:bg-primary-foreground/10 focus-visible:ring-3 focus-visible:ring-accent"
          >
            <Plus className="size-4" aria-hidden />
            הוסף ספק
          </button>
        </li>
        <li className="shrink-0">
          <button
            type="button"
            onClick={() => onEditModeChange(!editMode)}
            aria-pressed={editMode}
            className={cn(
              'flex h-9 items-center gap-1 rounded-full px-3 text-sm font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-accent',
              editMode
                ? 'bg-accent text-accent-foreground'
                : 'text-primary-foreground/90 hover:bg-primary-foreground/10',
            )}
          >
            {editMode ? <Check className="size-4" aria-hidden /> : <Settings2 className="size-4" aria-hidden />}
            {editMode ? 'סיום' : 'עריכת ספקים'}
          </button>
        </li>
      </ul>

      <Dialog open={pendingDelete !== null} onOpenChange={(o) => !o && setPendingDelete(null)}>
        <DialogContent dir="rtl" className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>{`למחוק את ${pendingDelete?.name ?? ''}?`}</DialogTitle>
            <DialogDescription>
              כל המצרכים, הטיוטה וההתראות של הספק יימחקו. אי אפשר לבטל פעולה זו.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:justify-start">
            <Button variant="destructive" onClick={confirmDelete}>
              <Trash2 aria-hidden />
              מחק ספק
            </Button>
            <Button variant="outline" onClick={() => setPendingDelete(null)}>
              ביטול
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </nav>
  )
}
