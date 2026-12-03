import { NextResponse } from 'next/server'
import { getNowPlayingForStation } from '@/lib/station'

export const dynamic = 'force-dynamic'
export const revalidate = 0

const valid = new Set(['manila', 'naga', 'cebu', 'davao'])
export async function GET(_request: Request, context: { params: Promise<{ station: string }> }) {
  const { station } = await context.params
  if (!valid.has(station)) return NextResponse.json({ error: 'Unknown station' }, { status: 404 })
  try {
    const data = await getNowPlayingForStation(station as 'manila' | 'naga' | 'cebu' | 'davao')
    return NextResponse.json(data, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('[morefm] station playback failed', station, error)
    return NextResponse.json({ error: 'Station unavailable' }, { status: 500 })
  }
}
