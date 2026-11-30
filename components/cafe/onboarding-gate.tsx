'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  BellRing,
  Download,
  LockKeyhole,
  LockOpen,
  RefreshCw,
  ScanFace,
  Share,
  ShieldCheck,
  SquarePlus,
  Smartphone,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { registerServiceWorker } from '@/lib/alerts'
import {
  describeError,
  disableFaceLock,
  enableFaceLock,
  getLockMode,
  isBiometricAvailable,
  isUnlocked,
  setUnlocked,
  verifyFaceLock,
  type LockMode,
} from '@/lib/biometric'

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

type Permission = NotificationPermission | 'unsupported'

type Env = {
  installed: boolean
  ios: boolean
  desktop: boolean
  permission: Permission
}

const SKIP_KEY = 'cafe-desktop-skip'

let deferredPrompt: InstallPromptEvent | null = null
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferredPrompt = e as InstallPromptEvent
  })
}

function readEnv(): Env {
  const ua = navigator.userAgent
  const ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
  const mobile = ios || /Android|Mobile/i.test(ua)
  return {
    installed:
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true,
    ios,
    desktop: !mobile,
    permission: typeof Notification === 'undefined' ? 'unsupported' : Notification.permission,
  }
}

type LockContextValue = {
  lock: () => void
  faceLockEnabled: boolean
  setLockMode: (mode: LockMode) => void
}

const LockContext = createContext<LockContextValue>({
  lock: () => {},
  faceLockEnabled: false,
  setLockMode: () => {},
})
export const useAppLock = () => useContext(LockContext)

export function OnboardingGate({ children }: { children: ReactNode }) {
  const [env, setEnv] = useState<Env | null>(null)
  const [desktopSkip, setDesktopSkip] = useState(false)
  const [unlocked, setUnlockedState] = useState(false)
  const [lockMode, setLockMode] = useState<LockMode | null>(null)

  const refresh = useCallback(() => setEnv(readEnv()), [])

  useEffect(() => {
    refresh()
    setUnlockedState(isUnlocked())
    setLockMode(getLockMode())
    setDesktopSkip(sessionStorage.getItem(SKIP_KEY) === '1')
    const onVisible = () => document.visibilityState === 'visible' && refresh()
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', refresh)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', refresh)
    }
  }, [refresh])

  const lock = useCallback(() => {
    setUnlocked(false)
    setUnlockedState(false)
  }, [])

  const chooseMode = useCallback((mode: LockMode) => {
    setLockMode(mode)
    setUnlocked(true)
    setUnlockedState(true)
  }, [])

  const lockValue = useMemo(
    () => ({ lock, faceLockEnabled: lockMode === 'faceid', setLockMode: chooseMode }),
    [lock, lockMode, chooseMode],
  )

  const skipForDesktop = () => {
    sessionStorage.setItem(SKIP_KEY, '1')
    setDesktopSkip(true)
  }

  if (!env) return <div className="min-h-dvh bg-background" aria-busy="true" />

  const canSkip = env.desktop && desktopSkip

  if (!env.installed && !canSkip) {
    return <InstallStep env={env} onSkip={env.desktop ? skipForDesktop : undefined} />
  }

  if (env.permission !== 'granted' && !canSkip) {
    return (
      <NotificationStep
        env={env}
        onChange={refresh}
        onSkip={env.desktop ? skipForDesktop : undefined}
      />
    )
  }

  if (lockMode === null) return <LockChoiceStep onChosen={chooseMode} />

  if (lockMode === 'faceid' && !unlocked) {
    return (
      <FaceUnlockStep
        onUnlock={() => {
          setUnlocked(true)
          setUnlockedState(true)
        }}
      />
    )
  }

  return <LockContext.Provider value={lockValue}>{children}</LockContext.Provider>
}

function GateScreen({
  step,
  icon,
  title,
  description,
  children,
}: {
  step: number
  icon: ReactNode
  title: string
  description?: ReactNode
  children: ReactNode
}) {
  return (
    <main className="flex min-h-dvh flex-col items-center bg-background px-6 pt-[max(2.5rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]">
      <div className="flex w-full max-w-sm flex-1 flex-col items-center gap-8">
        <div className="flex w-full flex-col items-center gap-5 text-center">
          <img
            src="/icon-512.png"
            alt="לוגו האפליקציה"
            width={88}
            height={88}
            className="size-22 rounded-full shadow-md ring-1 ring-border"
          />
          <ol className="flex gap-2" aria-label={`שלב ${step} מתוך 3`}>
            {[1, 2, 3].map((n) => (
              <li
                key={n}
                aria-current={n === step ? 'step' : undefined}
                className={
                  n === step
                    ? 'h-1.5 w-8 rounded-full bg-primary'
                    : n < step
                      ? 'h-1.5 w-4 rounded-full bg-primary/40'
                      : 'h-1.5 w-4 rounded-full bg-border'
                }
              />
            ))}
          </ol>
          <div className="flex flex-col items-center gap-2">
            <span className="flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary">
              {icon}
            </span>
            <h1 className="font-heading text-2xl font-bold text-balance">{title}</h1>
            {description && <p className="leading-relaxed text-pretty text-muted-foreground">{description}</p>}
          </div>
        </div>
        {children}
      </div>
    </main>
  )
}

function InstallStep({ env, onSkip }: { env: Env; onSkip?: () => void }) {
  const [canPrompt, setCanPrompt] = useState(() => deferredPrompt !== null)
  const [installedNow, setInstalledNow] = useState(false)

  useEffect(() => {
    const onPrompt = () => setCanPrompt(true)
    const onInstalled = () => setInstalledNow(true)
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const install = async () => {
    if (!deferredPrompt) return
    await deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice
    deferredPrompt = null
    setCanPrompt(false)
    if (outcome === 'accepted') setInstalledNow(true)
  }

  return (
    <GateScreen
      step={1}
      icon={<Smartphone className="size-5" aria-hidden />}
      title="הוספה למסך הבית"
      description="כדי שהתראות ההזמנה יעבדו, יש להתקין את האפליקציה ולפתוח אותה מהאייקון במסך הבית."
    >
      {installedNow ? (
        <p className="rounded-xl bg-secondary px-4 py-3 text-center font-medium text-secondary-foreground">
          האפליקציה הותקנה. סגרו את הדפדפן ופתחו אותה מהאייקון החדש במסך הבית.
        </p>
      ) : env.ios ? (
        <ol className="flex w-full flex-col gap-3">
          <InstructionRow n={1} icon={<Share className="size-5" aria-hidden />}>
            לחץ על כפתור השיתוף למטה
          </InstructionRow>
          <InstructionRow n={2} icon={<SquarePlus className="size-5" aria-hidden />}>
            {'בחר "הוסף למסך הבית"'}
          </InstructionRow>
          <InstructionRow n={3} icon={<Smartphone className="size-5" aria-hidden />}>
            פתח מהאייקון החדש
          </InstructionRow>
        </ol>
      ) : canPrompt ? (
        <Button size="lg" className="h-14 w-full text-lg" onClick={install}>
          <Download className="size-5" aria-hidden />
          התקן אפליקציה
        </Button>
      ) : (
        <ol className="flex w-full flex-col gap-3">
          <InstructionRow n={1} icon={<span className="text-lg font-bold">⋮</span>}>
            פתח את תפריט הדפדפן
          </InstructionRow>
          <InstructionRow n={2} icon={<SquarePlus className="size-5" aria-hidden />}>
            {'בחר "התקן אפליקציה" או "הוסף למסך הבית"'}
          </InstructionRow>
          <InstructionRow n={3} icon={<Smartphone className="size-5" aria-hidden />}>
            פתח מהאייקון החדש
          </InstructionRow>
        </ol>
      )}
      {onSkip && <SkipLink onClick={onSkip} />}
    </GateScreen>
  )
}

function InstructionRow({ n, icon, children }: { n: number; icon: ReactNode; children: ReactNode }) {
  return (
    <li className="flex items-center gap-3 rounded-xl bg-card px-4 py-3 shadow-sm ring-1 ring-border">
      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
        {n}
      </span>
      <span className="flex-1 font-medium">{children}</span>
      <span className="text-primary">{icon}</span>
    </li>
  )
}

function NotificationStep({
  env,
  onChange,
  onSkip,
}: {
  env: Env
  onChange: () => void
  onSkip?: () => void
}) {
  const [busy, setBusy] = useState(false)

  const request = async () => {
    setBusy(true)
    try {
      await Notification.requestPermission()
      await registerServiceWorker()
    } finally {
      setBusy(false)
      onChange()
    }
  }

  const checkAgain = (
    <Button variant="outline" size="lg" className="h-12 w-full text-base" onClick={onChange}>
      <RefreshCw className="size-4" aria-hidden />
      בדוק שוב
    </Button>
  )

  return (
    <GateScreen
      step={2}
      icon={<BellRing className="size-5" aria-hidden />}
      title="הפעלת התראות חובה"
      description="האפליקציה מזכירה לך לשלוח הזמנות לספקים בזמן. ללא התראות לא ניתן להמשיך."
    >
      {env.permission === 'default' && (
        <Button size="lg" className="h-14 w-full text-lg" onClick={request} disabled={busy}>
          <BellRing className="size-5" aria-hidden />
          {busy ? 'ממתין לאישור...' : 'אשר התראות עכשיו'}
        </Button>
      )}

      {env.permission === 'denied' && (
        <div className="flex w-full flex-col gap-4">
          <div className="flex flex-col gap-2 rounded-xl bg-destructive/10 px-4 py-3 text-sm leading-relaxed">
            <p className="font-semibold text-destructive">ההתראות חסומות במכשיר</p>
            {env.ios ? (
              <p>{'פתחו את "הגדרות" ← "עדכונים" (Notifications) ← בחרו באפליקציה ← הפעילו "אפשר עדכונים".'}</p>
            ) : (
              <p>{'פתחו את הגדרות המכשיר ← אפליקציות ← בחרו באפליקציה ← התראות ← הפעילו. בדפדפן: לחצו על סמל המנעול ליד הכתובת ← הרשאות ← התראות ← אפשר.'}</p>
            )}
          </div>
          {checkAgain}
        </div>
      )}

      {env.permission === 'unsupported' && (
        <div className="flex w-full flex-col gap-4">
          <p className="rounded-xl bg-muted px-4 py-3 text-sm leading-relaxed">
            {env.ios
              ? 'התראות זמינות באייפון רק באפליקציה שנפתחה מהאייקון במסך הבית, ב-iOS 16.4 ומעלה. עדכנו את המכשיר ונסו שוב.'
              : 'הדפדפן הזה לא תומך בהתראות. פתחו את האפליקציה ב-Chrome.'}
          </p>
          {checkAgain}
        </div>
      )}

      {onSkip && <SkipLink onClick={onSkip} />}
    </GateScreen>
  )
}

function LockChoiceStep({ onChosen }: { onChosen: (mode: LockMode) => void }) {
  const [available, setAvailable] = useState<boolean | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    isBiometricAvailable().then(setAvailable)
  }, [])

  const enable = async () => {
    setBusy(true)
    setError('')
    try {
      await enableFaceLock()
      onChosen('faceid')
    } catch (e) {
      setError(describeError(e))
    } finally {
      setBusy(false)
    }
  }

  const skip = () => {
    disableFaceLock()
    onChosen('none')
  }

  return (
    <GateScreen
      step={3}
      icon={<ShieldCheck className="size-5" aria-hidden />}
      title="אבטחת האפליקציה (זיהוי פנים / Face ID)"
      description="בחרו אם לנעול את האפליקציה בזיהוי הפנים של המכשיר. אפשר לשנות זאת בכל עת בהגדרות."
    >
      <div className="flex w-full flex-col gap-3">
        <Button
          size="lg"
          className="h-auto min-h-16 w-full flex-col gap-0.5 py-3 text-lg"
          onClick={enable}
          disabled={busy || available === false}
        >
          <span className="flex items-center gap-2">
            <ScanFace className="size-5" aria-hidden />
            {busy ? 'ממתין לזיהוי...' : 'הפעל זיהוי פנים (מומלץ)'}
          </span>
          <span className="text-sm font-normal text-primary-foreground/80">
            {available === false ? 'המכשיר לא תומך בזיהוי ביומטרי' : 'ייפתח אוטומטית בכל כניסה'}
          </span>
        </Button>
        <Button variant="outline" size="lg" className="h-14 w-full text-base" onClick={skip} disabled={busy}>
          <LockOpen className="size-5" aria-hidden />
          המשך ללא נעילה
        </Button>
        <p role="alert" className="min-h-5 text-center text-sm font-medium text-destructive">
          {error}
        </p>
      </div>
    </GateScreen>
  )
}

function FaceUnlockStep({ onUnlock }: { onUnlock: () => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const started = useRef(false)

  const verify = useCallback(async () => {
    setBusy(true)
    setError('')
    try {
      if (await verifyFaceLock()) onUnlock()
      else setError('הזיהוי נכשל. נסו שוב.')
    } catch (e) {
      setError(describeError(e))
    } finally {
      setBusy(false)
    }
  }, [onUnlock])

  useEffect(() => {
    if (started.current) return
    started.current = true
    verify()
  }, [verify])

  return (
    <GateScreen
      step={3}
      icon={<LockKeyhole className="size-5" aria-hidden />}
      title="האפליקציה נעולה"
      description="השתמשו בזיהוי הפנים של המכשיר כדי להיכנס."
    >
      <div className="flex w-full flex-col items-center gap-4">
        <button
          type="button"
          onClick={verify}
          disabled={busy}
          aria-label="פתח עם זיהוי פנים"
          className="flex size-32 items-center justify-center rounded-full bg-primary/10 text-primary outline-none transition-colors hover:bg-primary/15 focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-60"
        >
          <ScanFace className={busy ? 'size-16 animate-pulse' : 'size-16'} aria-hidden />
        </button>
        <Button size="lg" className="h-14 w-full text-lg" onClick={verify} disabled={busy}>
          {busy ? 'ממתין לזיהוי...' : 'פתח עם זיהוי פנים'}
        </Button>
        <p role="alert" className="min-h-5 text-center text-sm font-medium text-destructive">
          {error}
        </p>
      </div>
    </GateScreen>
  )
}

function SkipLink({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mt-auto text-sm text-muted-foreground underline underline-offset-4 outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring"
    >
      דלג לבדיקה במחשב
    </button>
  )
}
