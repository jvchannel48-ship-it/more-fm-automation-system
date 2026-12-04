import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
export const revalidate = 900

const PLAYLISTS: Record<string, string[]> = {
  philippines: [
    'https://iptv-org.github.io/iptv/countries/ph.m3u',
    'https://raw.githubusercontent.com/Harleythetech/IPHTV/refs/heads/main/ph.m3u',
    'https://raw.githubusercontent.com/IPTV-Philippines/IPTV-Philippines/main/ph.m3u',
  ],
  music: ['https://iptv-org.github.io/iptv/categories/music.m3u'],
  news: ['https://iptv-org.github.io/iptv/categories/news.m3u'],
  entertainment: ['https://iptv-org.github.io/iptv/categories/entertainment.m3u'],
  movies: ['https://iptv-org.github.io/iptv/categories/movies.m3u'],
  kids: ['https://iptv-org.github.io/iptv/categories/kids.m3u'],
  public: ['https://iptv-org.github.io/iptv/categories/public.m3u'],
  sports: ['https://iptv-org.github.io/iptv/categories/sports.m3u'],
  documentary: ['https://iptv-org.github.io/iptv/categories/documentary.m3u'],
  education: ['https://iptv-org.github.io/iptv/categories/education.m3u'],
  religious: ['https://iptv-org.github.io/iptv/categories/religious.m3u'],
  general: ['https://iptv-org.github.io/iptv/categories/general.m3u'],
  series: ['https://iptv-org.github.io/iptv/categories/series.m3u'],
  asia: ['https://iptv-org.github.io/iptv/regions/asia.m3u'],
  asean: ['https://iptv-org.github.io/iptv/regions/asean.m3u'],
}

function attribute(line: string, name: string) {
  const match = line.match(new RegExp('(?:^|\\s)' + name + '="([^"]*)"'))
  return match?.[1] || ''
}

function parsePlaylist(source: string) {
  const channels: { id: string; name: string; group: string; logo: string; url: string }[] = []
  const lines = source.split(/\r?\n/)
  let meta = ''
  let hasDrmDirective = false
  for (const line of lines) {
    if (line.startsWith('#EXTINF:')) { meta = line; hasDrmDirective = false; continue }
    if (line.startsWith('#KODIPROP:')) { hasDrmDirective = true; continue }
    if (!line || line.startsWith('#') || !meta) continue
    try {
      const stream = new URL(line.trim())
      const host = stream.hostname.toLowerCase()
      const isYoutubePage = host === 'youtube.com' || host.endsWith('.youtube.com') || host === 'youtu.be'
      if (hasDrmDirective || stream.protocol !== 'https:' || stream.pathname.toLowerCase().endsWith('.mpd') || isYoutubePage) {
        meta = ''
        hasDrmDirective = false
        continue
      }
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
  }
  return channels
}

export async function GET(request: NextRequest) {
  const category = (request.nextUrl.searchParams.get('category') || 'philippines').toLowerCase()
  const urls = PLAYLISTS[category]
  if (!urls) return NextResponse.json({ error: 'Unknown playlist category.' }, { status: 400 })

  const results = await Promise.allSettled(urls.map(async url => {
    const response = await fetch(url, {
      cache: 'force-cache',
      next: { revalidate: 900 },
      signal: AbortSignal.timeout(15000),
      headers: { 'User-Agent': 'YSFM-WatchFree/1.0' },
    })
    if (!response.ok) throw new Error('Playlist unavailable')
    return parsePlaylist(await response.text())
  }))

  const merged = new Map<string, { id: string; name: string; group: string; logo: string; url: string }>()
  for (let index = 0; index < results.length; index++) {
    const result = results[index]
    if (result.status !== 'fulfilled') continue
    let sourceChannels = result.value
    // The extra PH community list contains mixed international and subscription feeds.
    // Only retain the locally identified public/community Philippine stations from it.
    if (urls[index].includes('IPTV-Philippines/IPTV-Philippines')) {
      const localNames = ['Mindanow Network TV', 'CLTV 36', 'PTV (720p)', 'Abante TV']
      sourceChannels = sourceChannels.filter(channel => localNames.some(name => channel.name.toLowerCase().includes(name.toLowerCase())))
    }
    for (const channel of sourceChannels) {
      if (!merged.has(channel.url)) merged.set(channel.url, channel)
    }
  }
  const channels = [...merged.values()].slice(0, 500)
  if (!channels.length) {
    return NextResponse.json({ error: 'Public IPTV playlist is temporarily unavailable.' }, { status: 502 })
  }
  return NextResponse.json({ channels, source: category === 'philippines' ? 'iptv-org + community playlist' : 'iptv-org' }, {
    headers: { 'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=3600' },
  })
}
