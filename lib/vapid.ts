// The VAPID public key is not secret; it is shipped to every browser that subscribes.
const DEFAULT_VAPID_PUBLIC_KEY =
  'BFBTMLdZWVnSB-VE2jEvK0e4cZAawOfse3GrDr5MvDnUtM8o764Jbx0V1VTVx0CO5R2EmofjewXvsgMGAATrFWI'

const DEFAULT_VAPID_SUBJECT = 'mailto:cafemalke.online@gmail.com'

export const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || DEFAULT_VAPID_PUBLIC_KEY

/** Push services require a `mailto:` or `https:` subject; accepts values like `<name@example.com>`. */
export function normalizeVapidSubject(value: string | undefined) {
  const trimmed = value?.trim().replace(/^<|>$/g, '').trim()
  if (!trimmed) return DEFAULT_VAPID_SUBJECT
  if (trimmed.startsWith('mailto:') || trimmed.startsWith('https://')) return trimmed
  if (trimmed.includes('@')) return `mailto:${trimmed}`
  return DEFAULT_VAPID_SUBJECT
}
