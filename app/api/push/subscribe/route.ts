import { NextResponse } from 'next/server'
import { getSupabaseAdmin, isMissingTable, MISSING_TABLES_MESSAGE } from '@/lib/server/supabase-admin'

function fail(error: string, status: number) {
  return NextResponse.json({ success: false, error }, { status })
}

function isPushEndpoint(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 2000) return false
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  const endpoint = body?.endpoint
  const p256dh = body?.keys?.p256dh
  const auth = body?.keys?.auth
  if (!isPushEndpoint(endpoint) || typeof p256dh !== 'string' || typeof auth !== 'string' || p256dh.length > 200 || auth.length > 100) {
    return fail('פרטי המנוי אינם תקינים', 400)
  }

  const supabase = getSupabaseAdmin()
  if (!supabase) return fail('Supabase אינו מוגדר', 500)

  const deviceLabel = typeof body.device_label === 'string' ? body.device_label.slice(0, 80) : null
  const { error } = await supabase.from('push_subscriptions').upsert(
    {
      endpoint,
      p256dh,
      auth,
      device_label: deviceLabel,
      user_agent: req.headers.get('user-agent')?.slice(0, 300) ?? null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'endpoint' },
  )
  if (error) return fail(isMissingTable(error) ? MISSING_TABLES_MESSAGE : error.message, 500)
  return NextResponse.json({ success: true })
}

export async function DELETE(req: Request) {
  const body = await req.json().catch(() => null)
  if (!isPushEndpoint(body?.endpoint)) return fail('פרטי המנוי אינם תקינים', 400)
  const supabase = getSupabaseAdmin()
  if (!supabase) return fail('Supabase אינו מוגדר', 500)
  const { error } = await supabase.from('push_subscriptions').delete().eq('endpoint', body.endpoint)
  if (error) return fail(isMissingTable(error) ? MISSING_TABLES_MESSAGE : error.message, 500)
  return NextResponse.json({ success: true })
}
