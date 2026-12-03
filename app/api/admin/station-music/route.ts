import { NextResponse } from 'next/server'
import { isAdmin } from '@/lib/auth'
import { readJson, writeJson } from '@/lib/storage'

export const dynamic = 'force-dynamic'
const KEY = 'station/music-rotation.json'
const ids = ['manila', 'naga', 'cebu', 'davao'] as const
type Artist = { name: string; genre: string; language: 'english' | 'tagalog' }
type Config = Record<typeof ids[number], Artist[]>
const empty: Config = { manila: [], naga: [], cebu: [], davao: [] }
function clean(value: any): Config {
  const out = { ...empty }
  for (const id of ids) out[id] = Array.isArray(value?.[id]) ? value[id].filter((a: any) => a && typeof a.name === 'string' && typeof a.genre === 'string' && (a.language === 'english' || a.language === 'tagalog')).slice(0, 250) : []
  return out
}
export async function GET() {
  if (!await isAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json(clean(await readJson(KEY, empty)), { headers: { 'Cache-Control': 'no-store' } })
}
export async function PUT(request: Request) {
  if (!await isAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = await request.json().catch(() => ({})) as { station?: string; artists?: unknown }
  if (!ids.includes(body.station as any) || !Array.isArray(body.artists)) return NextResponse.json({ error: 'Invalid station music setup.' }, { status: 400 })
  const current = clean(await readJson(KEY, empty))
  const artists = body.artists.filter((a: any) => a && typeof a.name === 'string' && typeof a.genre === 'string' && (a.language === 'english' || a.language === 'tagalog')).map((a: any) => ({ name: a.name.trim().slice(0, 100), genre: a.genre.trim().slice(0, 60), language: a.language })).filter((a: Artist) => a.name).slice(0, 250)
  current[body.station as keyof Config] = artists
  await writeJson(KEY, current)
  return NextResponse.json(current)
}
