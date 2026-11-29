'use client'

import { useCallback, useEffect, useState } from 'react'
import { Delete } from 'lucide-react'
import { cn } from '@/lib/utils'
import { PIN_LENGTH } from '@/lib/pin'

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'back'] as const

export function PinPad({ onSubmit }: { onSubmit: (pin: string) => boolean }) {
  const [digits, setDigits] = useState('')
  const [error, setError] = useState(false)
  const [shaking, setShaking] = useState(false)

  const press = useCallback(
    (key: string) => {
      if (shaking) return
      if (key === 'back') {
        setDigits((d) => d.slice(0, -1))
        return
      }
      const next = (digits + key).slice(0, PIN_LENGTH)
      setDigits(next)
      setError(false)
      if (next.length === PIN_LENGTH && !onSubmit(next)) {
        setError(true)
        setShaking(true)
        navigator.vibrate?.(200)
        window.setTimeout(() => {
          setShaking(false)
          setDigits('')
        }, 450)
      }
    },
    [digits, onSubmit, shaking],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) press(e.key)
      else if (e.key === 'Backspace') press('back')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [press])

  return (
    <div className="flex w-full max-w-72 flex-col items-center gap-8">
      <div className="flex flex-col items-center gap-3">
        <div
          dir="ltr"
          className={cn('flex gap-4', shaking && 'animate-shake')}
          role="img"
          aria-label={`הוזנו ${digits.length} מתוך ${PIN_LENGTH} ספרות`}
        >
          {Array.from({ length: PIN_LENGTH }, (_, i) => (
            <span
              key={i}
              className={cn(
                'size-4 rounded-full border-2 transition-colors',
                error
                  ? 'border-destructive bg-destructive'
                  : i < digits.length
                    ? 'border-primary bg-primary'
                    : 'border-muted-foreground/50',
              )}
            />
          ))}
        </div>
        <p role="alert" className="min-h-5 text-sm font-medium text-destructive">
          {error ? 'קוד שגוי, נסה שוב' : ''}
        </p>
      </div>

      <div dir="ltr" className="grid w-full grid-cols-3 gap-3">
        {KEYS.map((key, i) =>
          key === '' ? (
            <span key={i} aria-hidden />
          ) : (
            <button
              key={i}
              type="button"
              onClick={() => press(key)}
              aria-label={key === 'back' ? 'מחק ספרה' : key}
              className={cn(
                'flex aspect-square items-center justify-center rounded-full text-2xl font-semibold outline-none transition-colors select-none focus-visible:ring-3 focus-visible:ring-ring active:scale-95',
                key === 'back'
                  ? 'text-muted-foreground hover:bg-muted'
                  : 'bg-card text-foreground shadow-sm ring-1 ring-border hover:bg-muted',
              )}
            >
              {key === 'back' ? <Delete className="size-6" aria-hidden /> : key}
            </button>
          ),
        )}
      </div>
    </div>
  )
}
