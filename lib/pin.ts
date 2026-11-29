export const PIN_LENGTH = 4

const PIN_KEY = 'cafe-pin'
const UNLOCKED_KEY = 'cafe-unlocked'

const DEFAULT_PIN = /^\d{4}$/.test(process.env.NEXT_PUBLIC_APP_PIN ?? '')
  ? (process.env.NEXT_PUBLIC_APP_PIN as string)
  : '1234'

export function isValidPin(pin: string) {
  return new RegExp(`^\\d{${PIN_LENGTH}}$`).test(pin)
}

export function getPin() {
  try {
    const stored = localStorage.getItem(PIN_KEY)
    if (stored && isValidPin(stored)) return stored
  } catch {}
  return DEFAULT_PIN
}

export function savePin(pin: string) {
  if (!isValidPin(pin)) throw new Error('invalid pin')
  localStorage.setItem(PIN_KEY, pin)
}

export function isUnlocked() {
  try {
    return sessionStorage.getItem(UNLOCKED_KEY) === '1'
  } catch {
    return false
  }
}

export function setUnlocked(unlocked: boolean) {
  try {
    if (unlocked) sessionStorage.setItem(UNLOCKED_KEY, '1')
    else sessionStorage.removeItem(UNLOCKED_KEY)
  } catch {}
}
