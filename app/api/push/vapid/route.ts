import { NextResponse } from 'next/server'
import * as webpush from 'web-push'
import { getVapidPrivateKey } from '@/lib/server/push'

export const dynamic = 'force-dynamic'

export function GET() {
  const keys = webpush.generateVAPIDKeys()
  return NextResponse.json(
    {
      NEXT_PUBLIC_VAPID_PUBLIC_KEY: keys.publicKey,
      VAPID_PRIVATE_KEY: keys.privateKey,
      configured: Boolean(getVapidPrivateKey()),
    },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
