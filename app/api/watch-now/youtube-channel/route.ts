import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
export const revalidate = 3600

export async function GET(request: NextRequest) {
  const handle = (request.nextUrl.searchParams.get('handle') || '').replace(/^@/, '')
  if (!/^[a-zA-Z0-9._-]{2,60}$/.test(handle)) {
    return NextResponse.json({ error: 'Invalid YouTube channel handle.' }, { status: 400 })
  }

  try {
    const response = await fetch('https://www.youtube.com/@' + encodeURIComponent(handle), {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; YSFM-WatchFree/1.0)' },
      cache: 'force-cache',
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(10000),
    })
    if (!response.ok) throw new Error('YouTube channel unavailable')
    const html = await response.text()
    const channelId = html.match(/"externalId"\s*:\s*"(UC[a-zA-Z0-9_-]{20,})"/)?.[1]
      || html.match(/"channelId"\s*:\s*"(UC[a-zA-Z0-9_-]{20,})"/)?.[1]
    if (!channelId) {
      return NextResponse.json({ error: 'Hindi ma-resolve ang official YouTube channel.' }, { status: 404 })
    }
    return NextResponse.json({ channelId }, {
      headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' },
    })
  } catch {
    return NextResponse.json({ error: 'Hindi ma-load ang YouTube channel ngayon.' }, { status: 502 })
  }
}
