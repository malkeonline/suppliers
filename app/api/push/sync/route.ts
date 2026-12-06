import { NextResponse } from 'next/server'
import { getSupabaseAdmin, isMissingTable, MISSING_TABLES_MESSAGE } from '@/lib/server/supabase-admin'

const MAX_BYTES = 200_000

/** Mirrors the reminder schedule from the device so the cron route can see which alerts are due. */
export async function POST(req: Request) {
  const raw = await req.text()
  if (raw.length > MAX_BYTES) return NextResponse.json({ success: false, error: 'גדול מדי' }, { status: 413 })

  let body: Record<string, unknown>
  try {
    body = JSON.parse(raw)
  } catch {
    return NextResponse.json({ success: false, error: 'בקשה לא תקינה' }, { status: 400 })
  }

  const isObject = (v: unknown) => typeof v === 'object' && v !== null && !Array.isArray(v)
  if (!Array.isArray(body.alerts) || !Array.isArray(body.suppliers) || !isObject(body.completions) || !isObject(body.alertStatus)) {
    return NextResponse.json({ success: false, error: 'בקשה לא תקינה' }, { status: 400 })
  }

  const supabase = getSupabaseAdmin()
  if (!supabase) return NextResponse.json({ success: false, error: 'Supabase אינו מוגדר' }, { status: 500 })

  const suppliers = (body.suppliers as { id?: unknown; name?: unknown }[])
    .filter((s) => typeof s?.id === 'string' && typeof s?.name === 'string')
    .map((s) => ({ id: s.id, name: s.name }))

  const { error } = await supabase.from('reminder_state').upsert({
    id: 'main',
    alerts: body.alerts,
    completions: body.completions,
    alert_status: body.alertStatus,
    suppliers,
    manager_phone: typeof body.managerPhone === 'string' ? body.managerPhone.slice(0, 30) : '',
    updated_at: new Date().toISOString(),
  })
  if (error) {
    const message = isMissingTable(error) ? MISSING_TABLES_MESSAGE : error.message
    return NextResponse.json({ success: false, error: message }, { status: 500 })
  }
  return NextResponse.json({ success: true })
}
