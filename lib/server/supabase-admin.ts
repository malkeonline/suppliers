import 'server-only'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

let client: SupabaseClient | null = null

function isHttpUrl(value: string | undefined): value is string {
  return !!value && /^https?:\/\//.test(value)
}

/** Reads the project ref from a legacy JWT key so the URL can't drift from the key. */
function projectUrlFromKey(key: string) {
  const payload = key.split('.')[1]
  if (!payload) return null
  try {
    const { ref } = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { ref?: string }
    return ref && /^[a-z0-9]{20}$/.test(ref) ? `https://${ref}.supabase.co` : null
  } catch {
    return null
  }
}

/**
 * Prefers the second project (gwqtxoznlsmfqbzsjkpd) whose service-role key is in
 * SUPABASE_SECRET_KEY_2, falling back to the original SUPABASE_* pair.
 */
function resolveConfig() {
  const key2 = process.env.SUPABASE_SECRET_KEY_2
  if (key2 && !key2.startsWith('process.')) {
    const url = isHttpUrl(process.env.SUPABASE_URL_2) ? process.env.SUPABASE_URL_2 : projectUrlFromKey(key2)
    if (url) return { url, key: key2 }
  }
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_SECRET_KEY
  return isHttpUrl(url) && key ? { url, key } : null
}

export function getSupabaseAdmin() {
  const config = resolveConfig()
  if (!config) return null
  client ??= createClient(config.url, config.key, { auth: { persistSession: false, autoRefreshToken: false } })
  return client
}

/** PostgREST reports a missing table as 42P01 / PGRST205. */
export function isMissingTable(error: { code?: string } | null) {
  return error?.code === '42P01' || error?.code === 'PGRST205'
}

export const MISSING_TABLES_MESSAGE =
  'טבלאות ההתראות עדיין לא נוצרו ב-Supabase. הריצו את קובץ ה-SQL ב-SQL Editor של הפרויקט'
