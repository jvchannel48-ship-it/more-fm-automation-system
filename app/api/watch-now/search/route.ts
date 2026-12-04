import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const query = (request.nextUrl.searchParams.get('q') || '').trim().slice(0, 120)
  const key = process.env.YOUTUBE_API_KEY
  if (!key) return NextResponse.json({ error: 'YouTube API key is not configured yet.', items: [] }, { status: 503 })
  if (query.length < 2) return NextResponse.json({ items: [] })
  try {
    const url = new URL('https://www.googleapis.com/youtube/v3/search')
    url.search = new URLSearchParams({ part: 'snippet', type: 'video', maxResults: '18', safeSearch: 'strict', q: query, key }).toString()
    const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(12000) })
    const data = await response.json()
    if (!response.ok) return NextResponse.json({ error: data?.error?.message || 'YouTube search failed.', items: [] }, { status: response.status })
    const items = (data.items || []).map((item: any) => ({
      id: String(item.id?.videoId || ''),
      title: String(item.snippet?.title || ''),
      channel: String(item.snippet?.channelTitle || ''),
      thumbnail: String(item.snippet?.thumbnails?.medium?.url || item.snippet?.thumbnails?.default?.url || ''),
      publishedAt: String(item.snippet?.publishedAt || ''),
    })).filter((item: any) => item.id)
    return NextResponse.json({ items }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return NextResponse.json({ error: 'Unable to reach YouTube right now.', items: [] }, { status: 502 })
  }
}
