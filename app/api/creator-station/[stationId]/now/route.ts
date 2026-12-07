import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
export const revalidate = 0

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://rmpsxaxchzhxzzkauskl.supabase.co'
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_mMzXASkcJH02SmqkZE28iw_PObZDv37'
const API_BASE = 'https://betadash-api-swordslush-production.up.railway.app/mp3juice/api'

type SearchItem = { id?: string; title?: string; artist?: string; url?: string; duration?: string; uploader?: string }
function seconds(value = '') {
  const parts = value.split(':').map(Number)
  if (!parts.length || parts.some(n => !Number.isFinite(n))) return 0
  return parts.reduce((total, n) => total * 60 + n, 0)
}

export async function GET(_request: Request, context: { params: Promise<{ stationId: string }> }) {
  const { stationId } = await context.params
  if (!/^[0-9a-f-]{20,}$/i.test(stationId)) return NextResponse.json({ error: 'Invalid station ID' }, { status: 400 })
  try {
    const stationResponse = await fetch(
      `${SUPABASE_URL}/rest/v1/radio_stations?select=id,name,genre,country,language,is_published&id=eq.${encodeURIComponent(stationId)}&is_published=eq.true&limit=1`,
      { headers: { apikey: SUPABASE_KEY }, cache: 'no-store', signal: AbortSignal.timeout(10000) },
    )
    if (!stationResponse.ok) throw new Error('Could not load station profile')
    const rows = await stationResponse.json()
    const station = rows?.[0]
    if (!station) return NextResponse.json({ error: 'Station is not published' }, { status: 404 })

    const genre = String(station.genre || 'Adult Contemporary')
    const language = String(station.language || 'English')
    const queries = [
      `${genre} ${language} popular songs`,
      `${genre} hits ${station.country || ''}`,
      `${genre} radio music`,
    ]
    for (const query of queries) {
      const searchResponse = await fetch(`${API_BASE}?search=${encodeURIComponent(query)}`, { cache: 'no-store', signal: AbortSignal.timeout(15000) })
      if (!searchResponse.ok) continue
      const data = await searchResponse.json()
      const items: SearchItem[] = Array.isArray(data?.items) ? data.items : []
      const candidates = items.filter(item => item.url && item.title && seconds(item.duration) >= 120 && seconds(item.duration) <= 480)
      for (const item of candidates.sort(() => Math.random() - 0.5).slice(0, 8)) {
        const downloadResponse = await fetch(`${API_BASE}?download=${encodeURIComponent(item.url!)}&type=mp3`, { cache: 'no-store', signal: AbortSignal.timeout(30000) })
        if (!downloadResponse.ok) continue
        const download = await downloadResponse.json()
        if (download?.downloadUrl) return NextResponse.json({
          station: station.name,
          genre,
          title: item.title,
          artist: item.artist || item.uploader || station.name,
          src: download.downloadUrl,
          duration: seconds(item.duration),
          serverTime: Date.now(),
        }, { headers: { 'Cache-Control': 'no-store' } })
      }
    }
    return NextResponse.json({ error: 'No playable songs found for this station genre yet. Try again shortly.' }, { status: 503 })
  } catch (error) {
    console.error('[creator-station] BetaDash playback failed', error)
    return NextResponse.json({ error: 'Station music service is temporarily unavailable.' }, { status: 502 })
  }
}
