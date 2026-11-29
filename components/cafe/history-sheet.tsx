'use client'

import { useState } from 'react'
import { History, RotateCcw, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'
import { formatHebrewDate, formatTime, todayKey } from '@/lib/order-utils'
import { useStore } from '@/lib/store'

export function HistorySheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { state, actions, setActiveSupplierId } = useStore()
  const [filter, setFilter] = useState<string>('all')
  const entries = state.history.filter((h) => filter === 'all' || h.supplierId === filter)

  const groups = new Map<string, typeof entries>()
  for (const entry of entries) {
    const key = todayKey(new Date(entry.timestamp))
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)!.push(entry)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-full gap-0 overflow-y-auto sm:max-w-md">
        <SheetHeader className="border-b">
          <SheetTitle className="font-heading text-lg">היסטוריית הזמנות</SheetTitle>
          <SheetDescription>כל הזמנה שנשלחה נשמרת כאן. אפשר לשחזר ולשלוח שוב.</SheetDescription>
        </SheetHeader>

        <div className="flex gap-1.5 overflow-x-auto border-b px-4 py-3">
          {[{ id: 'all', name: 'הכל' }, ...state.suppliers].map((s) => (
            <Button
              key={s.id}
              size="sm"
              variant={filter === s.id ? 'default' : 'outline'}
              aria-pressed={filter === s.id}
              onClick={() => setFilter(s.id)}
              className="shrink-0"
            >
              {s.name}
            </Button>
          ))}
        </div>

        <div className="flex flex-col gap-6 p-4">
          {entries.length === 0 && (
            <div className="flex flex-col items-center gap-2 py-12 text-center text-muted-foreground">
              <History className="size-8" aria-hidden />
              <p>עדיין לא נשלחו הזמנות.</p>
            </div>
          )}
          {Array.from(groups.entries()).map(([day, items]) => (
            <section key={day} className="flex flex-col gap-2">
              <h3 className="text-sm font-semibold text-muted-foreground">{formatHebrewDate(items[0].timestamp)}</h3>
              <ul className="flex flex-col gap-2">
                {items.map((entry) => (
                  <li key={entry.id} className="flex flex-col gap-2 rounded-xl border bg-card p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium">{entry.supplierName}</span>
                      <div className="flex items-center gap-2 text-xs">
                        <span
                          className={cn(
                            'rounded-full px-2 py-0.5 font-medium',
                            entry.status === 'auto'
                              ? 'bg-primary/10 text-primary'
                              : 'bg-secondary text-secondary-foreground',
                          )}
                        >
                          {entry.status === 'auto' ? 'אוטומטי' : 'ידני'}
                        </span>
                        <span className="text-muted-foreground" dir="ltr">
                          {formatTime(entry.timestamp)}
                        </span>
                      </div>
                    </div>
                    <p className="line-clamp-4 whitespace-pre-line rounded-lg bg-paper p-2 text-sm leading-relaxed">
                      {entry.message}
                    </p>
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive"
                        onClick={() => actions.deleteHistory(entry.id)}
                      >
                        <Trash2 aria-hidden />
                        מחק
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={!state.suppliers.some((s) => s.id === entry.supplierId)}
                        onClick={() => {
                          actions.restoreOrder(entry.id)
                          setActiveSupplierId(entry.supplierId)
                          onOpenChange(false)
                          toast.success('ההזמנה שוחזרה. אפשר לערוך ולשלוח שוב.')
                        }}
                      >
                        <RotateCcw aria-hidden />
                        שחזר ושלח שוב
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  )
}
