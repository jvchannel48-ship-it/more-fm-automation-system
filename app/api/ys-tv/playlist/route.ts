import { createHash } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { isAdmin } from '@/lib/auth'
import { readJson, writeJson } from '@/lib/storage'

export const dynamic = 'force-dynamic'
export const revalidate = 0

type Channel = { id: string; name: string; url: string; format: 'hls' | 'dash'; source: string }
type Library = { channels: Channel[]; activeId: string | null; sources: string[] }
const STORE_KEY = 'ys-tv/iptv-playlist.json'
const PH_CHANNEL = /philippin|kapamilya|abs[\s-]?cbn|cinemo|cinema\s*one|teleradyo|gma|tv\s*5|tv5|ptv|alltv|a2z|inc\s*tv|inc\s*radio|tv\s*maria|abante\s*tv|cltv|cctn|bilyonario|mindanow|deped\s*tv|hope\s*channel\s*philippines|smni|filam\s*tv/i

function emptyLibrary(): Library { return { channels: [], activeId: null, sources: [] } }
async function getLibrary(): Promise<Library> {
  const data = await readJson<Partial<Library>>(STORE_KEY, {})
  const channels = Array.isArray(data.channels) ? data.channels.filter((v): v is Channel => !!v && typeof v.id === 'string' && typeof v.name === 'string' && typeof v.url === 'string' && (v.format === 'hls' || v.format === 'dash')) : []
  return { channels, activeId: typeof data.activeId === 'string' ? data.activeId : null, sources: Array.isArray(data.sources) ? data.sources.filter((v): v is string => typeof v === 'string') : [] }
}
function parseM3U(text: string, source: string): Channel[] {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/)
  const channels: Channel[] = []
  let name = ''
  for (const raw of lines) {
    const line = raw.trim()
    if (!line) continue
    if (line.startsWith('#EXTINF')) {
      name = line.slice(line.lastIndexOf(',') + 1).trim() || line.match(/tvg-name="([^"]+)"/)?.[1] || 'Philippine TV'
      continue
    }
    if (line.startsWith('#')) continue
    if (!name) continue
    try {
      const url = new URL(line)
      if (url.protocol !== 'https:') { name = ''; continue }
      if (!/\.(m3u8|mpd)(?:$|\?)/i.test(url.pathname + url.search)) { name = ''; continue }
      if (!PH_CHANNEL.test(name) || /adult|xxx|porn|erotic|18\+/i.test(name)) { name = ''; continue }
      const format = /\.mpd(?:$|\?)/i.test(url.pathname + url.search) ? 'dash' : 'hls'
      const id = createHash('sha256').update(name + '|' + url.toString()).digest('hex').slice(0, 16)
      channels.push({ id, name: name.slice(0, 120), url: url.toString(), format, source })
    } catch { /* Ignore malformed playlist entries. */ }
    name = ''
  }
  return channels
}

export async function GET() {
  const library = await getLibrary()
  const selected = library.channels.find(channel => channel.id === library.activeId) || null
  return NextResponse.json({ ...library, selected }, { headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(request: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ message: 'Admin login required.' }, { status: 401 })
  const body = await request.json().catch(() => ({})) as { name?: unknown; url?: unknown }
  if (typeof body.url !== 'string') return NextResponse.json({ message: 'Missing playlist URL.' }, { status: 400 })
  let url: URL
  try { url = new URL(body.url) } catch { return NextResponse.json({ message: 'Invalid playlist URL.' }, { status: 400 }) }
  if (url.protocol !== 'https:' || !(url.hostname === 'raw.githubusercontent.com' || url.hostname === 'iptv-org.github.io')) {
    return NextResponse.json({ message: 'GitHub raw o iptv-org playlist URL lang ang puwedeng i-import.' }, { status: 400 })
  }
  try {
    const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(15000), headers: { Accept: 'application/vnd.apple.mpegurl, text/plain, */*' } })
    if (!response.ok) return NextResponse.json({ message: 'Hindi ma-download ang playlist source.' }, { status: 502 })
    const text = await response.text()
    if (text.length > 2_000_000 || !text.trimStart().startsWith('#EXTM3U')) return NextResponse.json({ message: 'Invalid o masyadong malaking M3U playlist.' }, { status: 400 })
    const name = typeof body.name === 'string' ? body.name.slice(0, 80) : 'Philippine IPTV'
    const imported = parseM3U(text, name)
    if (!imported.length) return NextResponse.json({ message: 'Walang suportadong Philippine HLS/DASH channel na nahanap sa playlist.' }, { status: 422 })
    const library = await getLibrary()
    const byUrl = new Map(library.channels.map(channel => [channel.url, channel]))
    for (const channel of imported) byUrl.set(channel.url, channel)
    const channels = Array.from(byUrl.values()).slice(0, 400)
    const sources = Array.from(new Set([...library.sources, url.toString()]))
    const next = { ...library, channels, sources }
    await writeJson(STORE_KEY, next)
    return NextResponse.json({ ...next, selected: next.channels.find(channel => channel.id === next.activeId) || null, imported: imported.length }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    const message = error instanceof Error && error.name === 'TimeoutError' ? 'Nag-timeout ang playlist source.' : 'Hindi ma-import ang playlist sa ngayon.'
    return NextResponse.json({ message }, { status: 502 })
  }
}

export async function PUT(request: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ message: 'Admin login required.' }, { status: 401 })
  const body = await request.json().catch(() => ({})) as { activeId?: unknown }
  if (typeof body.activeId !== 'string') return NextResponse.json({ message: 'Pumili muna ng channel.' }, { status: 400 })
  const library = await getLibrary()
  if (!library.channels.some(channel => channel.id === body.activeId)) return NextResponse.json({ message: 'Hindi makita ang napiling channel.' }, { status: 404 })
  const next = { ...library, activeId: body.activeId }
  await writeJson(STORE_KEY, next)
  return NextResponse.json({ ...next, selected: next.channels.find(channel => channel.id === next.activeId) || null }, { headers: { 'Cache-Control': 'no-store' } })
}
