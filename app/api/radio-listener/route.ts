import { NextRequest, NextResponse } from 'next/server'
import { pingLiveListener, removeLiveListener, getLiveListenerStats, readJson, writeJson } from '@/lib/storage'
import { currentUser } from '@/lib/account-auth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function validSessionId(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
}

export async function GET() {
  try {
    const stats = await getLiveListenerStats()
    return NextResponse.json(stats, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('[morefm] listener stats failed', error)
    return NextResponse.json({ error: 'Live listener stats unavailable', total: null, byCountry: [] }, { status: 503 })
  }
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}))
  if (!validSessionId(body.sessionId)) return NextResponse.json({ error: 'Invalid listener session' }, { status: 400 })
  const country = (request.headers.get('x-vercel-ip-country') ?? 'XX').toUpperCase()
  const countryCode = /^[A-Z]{2}$/.test(country) ? country : 'XX'
  try {
    await pingLiveListener(body.sessionId, countryCode)
    const user = await currentUser()
    if (user) {
      type Account = { id?: string; listenDate?: string; listenSeconds?: number; lastListenAt?: number; points?: number; missionAwardedDate?: string }
      const path = 'accounts/ysfm-users.json'
      const accounts = await readJson<Account[]>(path, [])
      const account = accounts.find(item => item.id === user.id)
      if (account) {
        const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
        const now = Date.now()
        const previous = Number(account.lastListenAt || 0)
        const delta = previous ? Math.floor((now - previous) / 1000) : 0
        if (account.listenDate !== today) { account.listenDate = today; account.listenSeconds = 0 }
        if (delta >= 20 && delta <= 45) account.listenSeconds = Math.min(7200, (account.listenSeconds || 0) + delta)
        account.lastListenAt = now
        if ((account.listenSeconds || 0) >= 7200 && account.missionAwardedDate !== today) {
          account.points = (account.points || 0) + 20
          account.missionAwardedDate = today
        }
        await writeJson(path, accounts)
      }
    }
    return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('[morefm] listener ping failed', error)
    return NextResponse.json({ error: 'Listener tracking unavailable' }, { status: 503 })
  }
}

export async function DELETE(request: NextRequest) {
  const body = await request.json().catch(() => ({}))
  if (!validSessionId(body.sessionId)) return NextResponse.json({ ok: true })
  try {
    await removeLiveListener(body.sessionId)
    return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('[morefm] listener cleanup failed', error)
    return NextResponse.json({ error: 'Listener cleanup unavailable' }, { status: 503 })
  }
}
