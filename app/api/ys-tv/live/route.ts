import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
export const revalidate = 0

const BETADASH_API = 'https://betadash-api-swordslush-production.up.railway.app/mp3juice/api'

type BetaDashItem = {
  id?: string
  title?: string
  url?: string
  duration?: string
  thumbnail?: string
  artist?: string
  uploader?: string
  channel?: string
  description?: string
}
function getYouTubeId(item: BetaDashItem): string {
  if (item.id && /^[a-zA-Z0-9_-]{6,}$/.test(item.id)) return item.id
  if (!item.url) return ''
  try {
    const url = new URL(item.url)
    if (url.hostname.endsWith('youtu.be')) return url.pathname.slice(1)
    if (url.searchParams.get('v')) return url.searchParams.get('v') || ''
    const parts = url.pathname.split('/')
    const marker = parts.findIndex((part) => ['embed', 'shorts', 'live'].includes(part))
    return marker >= 0 ? parts[marker + 1] || '' : ''
  } catch {
    return ''
  }
}
export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams
    const q = (params.get('q') || 'full episodes').trim().slice(0, 120)
    const endpoint = new URL(BETADASH_API)
    endpoint.searchParams.set('search', q)
    const response = await fetch(endpoint, {
      cache: 'no-store',
      signal: AbortSignal.timeout(20_000),
      headers: { Accept: 'application/json' },
    })
    const data = await response.json()
    if (!response.ok) {
      return NextResponse.json(
        { items: [], playlists: [], message: 'Hindi sumagot nang maayos ang Betadash API. Subukan ulit mamaya.' },
        { status: 502, headers: { 'Cache-Control': 'no-store' } },
      )
    }
    const sourceItems: BetaDashItem[] = Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : []
    const items = sourceItems.map((item) => {
      const id = getYouTubeId(item)
      if (!id) return null
      return {
        id,
        title: item.title || 'Untitled video',
        description: item.description || '',
        channel: item.channel || item.uploader || item.artist || 'YouTube',
        duration: item.duration || '',
        publishedAt: '',
        thumbnail: item.thumbnail || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
        url: item.url || `https://www.youtube.com/watch?v=${id}`,
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
      }
    }).filter(Boolean)
    return NextResponse.json(
      { items, playlists: [], nextPageToken: null, total: items.length, source: 'Betadash MP3Juice API' },
      { headers: { 'Cache-Control': 'public, s-maxage=90, stale-while-revalidate=300' } },
    )
  } catch (error) {
    const message = error instanceof Error && error.name === 'TimeoutError'
      ? 'Nag-timeout ang Betadash API. Subukan ulit mamaya.'
      : 'Hindi maabot ang Betadash API sa ngayon.'
    return NextResponse.json({ items: [], playlists: [], message }, {
      status: 502,
      headers: { 'Cache-Control': 'no-store' },
    })
  }
}
