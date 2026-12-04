import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
export const revalidate = 900

const PLAYLISTS: Record<string, string> = {
  philippines: 'https://raw.githubusercontent.com/Harleythetech/IPHTV/refs/heads/main/ph.m3u',
  music: 'https://iptv-org.github.io/iptv/categories/music.m3u',
  news: 'https://iptv-org.github.io/iptv/categories/news.m3u',
  entertainment: 'https://iptv-org.github.io/iptv/categories/entertainment.m3u',
  movies: 'https://iptv-org.github.io/iptv/categories/movies.m3u',
  kids: 'https://iptv-org.github.io/iptv/categories/kids.m3u',
  public: 'https://iptv-org.github.io/iptv/categories/public.m3u',
  sports: 'https://iptv-org.github.io/iptv/categories/sports.m3u',
  documentary: 'https://iptv-org.github.io/iptv/categories/documentary.m3u',
  education: 'https://iptv-org.github.io/iptv/categories/education.m3u',
  religious: 'https://iptv-org.github.io/iptv/categories/religious.m3u',
  general: 'https://iptv-org.github.io/iptv/categories/general.m3u',
  series: 'https://iptv-org.github.io/iptv/categories/series.m3u',
}

function attribute(line: string, name: string) {
  const match = line.match(new RegExp('(?:^|\\s)' + name + '="([^"]*)"'))
  return match?.[1] || ''
}

export async function GET(request: NextRequest) {
  const category = (request.nextUrl.searchParams.get('category') || 'philippines').toLowerCase()
  const url = PLAYLISTS[category]
  if (!url) return NextResponse.json({ error: 'Unknown playlist category.' }, { status: 400 })
  try {
    const response = await fetch(url, {
      cache: 'force-cache',
      next: { revalidate: 900 },
      signal: AbortSignal.timeout(15000),
      headers: { 'User-Agent': 'YSFM-WatchFree/1.0' },
    })
    if (!response.ok) return NextResponse.json({ error: 'Public IPTV playlist is temporarily unavailable.' }, { status: 502 })
    const source = await response.text()
    const lines = source.split(/\r?\n/)
    const channels: { id: string; name: string; group: string; logo: string; url: string }[] = []
    let meta = ''
    let hasDrmDirective = false
    for (const line of lines) {
      if (line.startsWith('#EXTINF:')) { meta = line; hasDrmDirective = false; continue }
      if (line.startsWith('#KODIPROP:')) { hasDrmDirective = true; continue }
      if (!line || line.startsWith('#') || !meta) continue
      try {
        const stream = new URL(line.trim())
        if (hasDrmDirective || stream.protocol !== 'https:' || stream.pathname.toLowerCase().endsWith('.mpd')) { meta = ''; hasDrmDirective = false; continue }
        const name = meta.slice(meta.lastIndexOf(',') + 1).trim() || 'Live channel'
        channels.push({
          id: stream.href,
          name: name.slice(0, 140),
          group: attribute(meta, 'group-title') || 'Other',
          logo: attribute(meta, 'tvg-logo'),
          url: stream.href,
        })
      } catch {}
      meta = ''
      hasDrmDirective = false
      if (channels.length >= 350) break
    }
    return NextResponse.json({ channels, source: category === 'philippines' ? 'Harleythetech/IPHTV' : 'iptv-org' }, {
      headers: { 'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=3600' },
    })
  } catch {
    return NextResponse.json({ error: 'Could not load the public IPTV playlist.' }, { status: 502 })
  }
}
