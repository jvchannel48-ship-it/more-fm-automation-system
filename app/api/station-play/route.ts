import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

const SUPABASE_URL = 'https://rmpsxaxchzhxzzkauskl.supabase.co'
const SUPABASE_KEY = 'sb_publishable_mMzXASkcJH02SmqkZE28iw_PObZDv37'

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}))
  const stationId = String(body.stationId || '')
  const listenerHash = String(body.listenerHash || '')
  if (!/^[0-9a-f-]{36}$/i.test(stationId) || !/^[0-9a-f-]{36}$/i.test(listenerHash)) {
    return NextResponse.json({ error: 'Invalid station or listener ID.' }, { status: 400 })
  }
  const headers = { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + SUPABASE_KEY, 'Content-Type': 'application/json' }
  try {
    const check = await fetch(SUPABASE_URL + '/rest/v1/rpc/is_radio_listener_blocked', {
      method: 'POST', headers, body: JSON.stringify({ p_station_id: stationId, p_listener_hash: listenerHash }), cache: 'no-store',
    })
    if (!check.ok) throw new Error('Listener access check failed.')
    if (await check.json()) return NextResponse.json({ blocked: true, error: 'You are blocked from listening to this station.' }, { status: 403 })
    const insert = await fetch(SUPABASE_URL + '/rest/v1/radio_station_listens', {
      method: 'POST', headers: { ...headers, Prefer: 'return=minimal' },
      body: JSON.stringify({ station_id: stationId, session_hash: listenerHash }), cache: 'no-store',
    })
    if (!insert.ok) throw new Error('Unable to record station play.')
    return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('[station-play] failed', error)
    return NextResponse.json({ error: 'Unable to verify station listener access.' }, { status: 503 })
  }
}
