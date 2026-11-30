export type LockMode = 'faceid' | 'none'

const MODE_KEY = 'cafe-lock-mode'
const CREDENTIAL_KEY = 'cafe-faceid-credential'
const UNLOCKED_KEY = 'cafe-unlocked'
const TIMEOUT = 60_000

function toBase64Url(buffer: ArrayBuffer) {
  return btoa(String.fromCharCode(...new Uint8Array(buffer)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}

function fromBase64Url(value: string) {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/')
  const bytes = atob(base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '='))
  return Uint8Array.from(bytes, (c) => c.charCodeAt(0))
}

function randomBytes(length: number) {
  return crypto.getRandomValues(new Uint8Array(length))
}

export function getLockMode(): LockMode | null {
  try {
    const mode = localStorage.getItem(MODE_KEY)
    if (mode === 'none') return 'none'
    if (mode === 'faceid' && localStorage.getItem(CREDENTIAL_KEY)) return 'faceid'
  } catch {}
  return null
}

export function disableFaceLock() {
  localStorage.setItem(MODE_KEY, 'none')
  localStorage.removeItem(CREDENTIAL_KEY)
}

export async function isBiometricAvailable() {
  try {
    return (
      typeof window !== 'undefined' &&
      'PublicKeyCredential' in window &&
      (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())
    )
  } catch {
    return false
  }
}

/** Registers a device-bound passkey and turns the Face ID lock on. */
export async function enableFaceLock() {
  const credential = (await navigator.credentials.create({
    publicKey: {
      challenge: randomBytes(32),
      rp: { name: 'הזמנות ספקים' },
      user: { id: randomBytes(16), name: 'cafe-orders', displayName: 'הזמנות ספקים' },
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 },
        { type: 'public-key', alg: -257 },
      ],
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        userVerification: 'required',
        residentKey: 'preferred',
      },
      attestation: 'none',
      timeout: TIMEOUT,
    },
  })) as PublicKeyCredential | null
  if (!credential) throw new Error('no credential')
  localStorage.setItem(CREDENTIAL_KEY, toBase64Url(credential.rawId))
  localStorage.setItem(MODE_KEY, 'faceid')
}

/** Prompts the device's biometric check against the registered passkey. */
export async function verifyFaceLock() {
  const id = localStorage.getItem(CREDENTIAL_KEY)
  if (!id) return false
  const assertion = await navigator.credentials.get({
    publicKey: {
      challenge: randomBytes(32),
      allowCredentials: [{ type: 'public-key', id: fromBase64Url(id), transports: ['internal'] }],
      userVerification: 'required',
      timeout: TIMEOUT,
    },
  })
  return assertion !== null
}

export function describeError(error: unknown) {
  const name = error instanceof DOMException ? error.name : ''
  if (name === 'NotAllowedError') return 'הזיהוי בוטל או שפג הזמן. נסו שוב.'
  if (name === 'SecurityError') return 'זיהוי פנים זמין רק באפליקציה המותקנת או באתר המאובטח.'
  if (name === 'InvalidStateError') return 'המכשיר כבר רשום. נסו שוב.'
  return 'זיהוי הפנים נכשל. נסו שוב.'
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
