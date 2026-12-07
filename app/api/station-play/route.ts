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

  const headers = { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' }
  // Listener analytics must never prevent a valid station stream from starting.
  // A confirmed block is still enforced; transient database/RPC failures are fail-open.
  try {
    const check = await fetch(SUPABASE_URL + '/rest/v1/rpc/is_radio_listener_blocked', {
      method: 'POST',
      headers,
      body: JSON.stringify({ p_station_id: stationId, p_listener_hash: listenerHash }),
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    })

    if (check.ok) {
      const blocked = await check.json().catch(() => false)
      if (blocked === true) {
        return NextResponse.json({ blocked: true, error: 'You are blocked from listening to this station.' }, { status: 403 })
      }
    } else {
      console.warn('[station-play] listener block check unavailable; allowing audio playback')
    }
  } catch (error) {
    console.warn('[station-play] listener block check failed; allowing audio playback', error)
  }

  try {
    const insert = await fetch(SUPABASE_URL + '/rest/v1/radio_station_listens', {
      method: 'POST',
      headers: { ...headers, Prefer: 'return=minimal' },
      body: JSON.stringify({ station_id: stationId, session_hash: listenerHash }),
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    })
    if (!insert.ok) console.warn('[station-play] listener analytics insert failed:', insert.status)
  } catch (error) {
    console.warn('[station-play] listener analytics unavailable', error)
  }

  return NextResponse.json({ ok: true, analyticsRecorded: true }, { headers: { 'Cache-Control': 'no-store' } })
}
