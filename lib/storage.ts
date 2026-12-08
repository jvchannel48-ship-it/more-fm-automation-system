import 'server-only'
import type { StationSettings } from './types'

function supabaseConfig() {
  const url = process.env.RJ_FM_SUPABASE_URL || process.env.NEXT_PUBLIC_RJ_FM_SUPABASE_URL || process.env.MY_PREFIX_SUPABASE_URL || process.env.NEXT_PUBLIC_MY_PREFIX_SUPABASE_URL
  const key = process.env.RJ_FM_SUPABASE_SERVICE_ROLE_KEY || process.env.RJ_FM_SUPABASE_SECRET_KEY || process.env.MY_PREFIX_SUPABASE_SERVICE_ROLE_KEY || process.env.MY_PREFIX_SUPABASE_SECRET_KEY
  if (!url || !key) throw new Error('Supabase server credentials are not configured')
  return { url: url.replace(/\/$/, ''), key }
}

function supabaseHeaders(key: string) {
  return { apikey: key, Authorization: `Bearer ${key}` }
}

export async function readJson<T>(pathname: string, fallback: T): Promise<T> {
  try {
    const { url, key } = supabaseConfig()
    const response = await fetch(`${url}/rest/v1/ysfm_kv?key=eq.${encodeURIComponent(pathname)}&select=value&limit=1`, {
      headers: { ...supabaseHeaders(key), Accept: 'application/json' },
      cache: 'no-store',
    })
    if (!response.ok) throw new Error(`Supabase read failed: ${response.status}`)
    const rows = await response.json() as Array<{ value: T }>
    return rows[0]?.value ?? fallback
  } catch (error) {
    console.error('[morefm] Supabase JSON read failed', error)
    return fallback
  }
}

export async function writeJson(pathname: string, data: unknown) {
  const { url, key } = supabaseConfig()
  const response = await fetch(`${url}/rest/v1/ysfm_kv?on_conflict=key`, {
    method: 'POST',
    headers: {
      ...supabaseHeaders(key),
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify({ key: pathname, value: data, updated_at: new Date().toISOString() }),
    cache: 'no-store',
  })
  if (!response.ok) {
    const detail = await response.text().catch(() => '')
    throw new Error(`Supabase JSON write failed: ${response.status} ${detail.slice(0, 300)}`)
  }
}

export async function uploadPublicImage(pathname: string, file: File): Promise<string> {
  const { url, key } = supabaseConfig()
  const headers = supabaseHeaders(key)
  const bucketResponse = await fetch(`${url}/storage/v1/bucket`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: 'ysfm-media', name: 'ysfm-media', public: true, file_size_limit: 8388608, allowed_mime_types: ['image/*'] }),
    cache: 'no-store',
  })
  if (!bucketResponse.ok && bucketResponse.status !== 409) {
    const detail = await bucketResponse.text().catch(() => '')
    throw new Error(`Supabase media bucket setup failed: ${bucketResponse.status} ${detail.slice(0, 200)}`)
  }
  const safePath = pathname.split('/').map(encodeURIComponent).join('/')
  const uploadResponse = await fetch(`${url}/storage/v1/object/ysfm-media/${safePath}`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': file.type || 'application/octet-stream', 'x-upsert': 'true' },
    body: await file.arrayBuffer(),
    cache: 'no-store',
  })
  if (!uploadResponse.ok) {
    const detail = await uploadResponse.text().catch(() => '')
    throw new Error(`Supabase image upload failed: ${uploadResponse.status} ${detail.slice(0, 200)}`)
  }
  return `${url}/storage/v1/object/public/ysfm-media/${safePath}`
}

export const SETTINGS_PATH = 'station/settings.json'
export const STATE_PATH = 'station/state-v2.json'

export const DEFAULT_SETTINGS: StationSettings = {
  broadcastEnabled: true,
  remixMode: false,
  fullBass: false,
  staticSoundEnabled: false,
  staticSoundWatts: 100000,
  autoPost: false,
  whatsNew: '',
  screenBannerEnabled: true,
  screenBanners: [],
  autoAddArtistNames: false,
  djYuanHongMode: false,
  dreamtrackJingleEnabled: true,
  calabangaJingleEnabled: true,
  midiokeVersion: '3.4.1',
  midiokeApkUrl: 'https://midioke-official.vercel.app/download/latest',
  midiokeWebsiteUrl: 'https://midioke-official.vercel.app',
  midiokeRemoteUrl: 'https://midioke-app.vercel.app/remote',
}

function validPublicHttpsUrl(value: unknown, fallback: string): string {
  if (typeof value !== 'string' || value.length > 500) return fallback
  try { const parsed = new URL(value); return parsed.protocol === 'https:' ? parsed.toString() : fallback } catch { return fallback }
}

export async function getSettings(): Promise<StationSettings> {
  const saved = await readJson<Partial<StationSettings>>(SETTINGS_PATH, {})
  return {
    broadcastEnabled: typeof saved.broadcastEnabled === 'boolean' ? saved.broadcastEnabled : true,
    remixMode: typeof saved.remixMode === 'boolean' ? saved.remixMode : false,
    fullBass: typeof saved.fullBass === 'boolean' ? saved.fullBass : false,
    staticSoundEnabled: typeof saved.staticSoundEnabled === 'boolean' ? saved.staticSoundEnabled : false,
    staticSoundWatts: [1000, 5000, 10000, 50000, 100000].includes(Number(saved.staticSoundWatts)) ? Number(saved.staticSoundWatts) as StationSettings['staticSoundWatts'] : 100000,
    autoPost: typeof saved.autoPost === 'boolean' ? saved.autoPost : false,
    whatsNew: typeof saved.whatsNew === 'string' ? saved.whatsNew : '',
    screenBannerEnabled: typeof saved.screenBannerEnabled === 'boolean' ? saved.screenBannerEnabled : true,
    screenBanners: Array.isArray(saved.screenBanners) ? saved.screenBanners.filter((v): v is string => typeof v === 'string').slice(0, 3) : [],
    customArtists: Array.isArray(saved.customArtists) ? saved.customArtists.filter((a:any)=>a&&typeof a.name==='string'&&typeof a.genre==='string'&&(a.language==='english'||a.language==='tagalog')).filter((a:any,i:number,all:any[])=>all.findIndex((b:any)=>b&&typeof b.name==='string'&&b.name.trim().toLowerCase()===a.name.trim().toLowerCase())===i) : [],
    cloudflareVerification: typeof saved.cloudflareVerification==='boolean' ? saved.cloudflareVerification : false,
    autoAddArtistNames: typeof saved.autoAddArtistNames==='boolean' ? saved.autoAddArtistNames : false,
    djYuanHongMode: typeof saved.djYuanHongMode === 'boolean' ? saved.djYuanHongMode : false,
    dreamtrackJingleEnabled: typeof saved.dreamtrackJingleEnabled === 'boolean' ? saved.dreamtrackJingleEnabled : true,
    calabangaJingleEnabled: typeof saved.calabangaJingleEnabled === 'boolean' ? saved.calabangaJingleEnabled : true,
    midiokeVersion: typeof saved.midiokeVersion === 'string' && saved.midiokeVersion.trim() && saved.midiokeVersion.trim() !== '3.3.9' ? saved.midiokeVersion.trim().slice(0, 30) : '3.4.1',
    midiokeApkUrl: validPublicHttpsUrl(saved.midiokeApkUrl, 'https://midioke-official.vercel.app/download/latest'),
    midiokeWebsiteUrl: validPublicHttpsUrl(saved.midiokeWebsiteUrl, 'https://midioke-official.vercel.app'),
    midiokeRemoteUrl: validPublicHttpsUrl(saved.midiokeRemoteUrl, 'https://midioke-app.vercel.app/remote'),
  }
}



export async function pingLiveListener(sessionId: string, countryCode: string) {
  const { url, key } = supabaseConfig()
  const now = new Date().toISOString()
  const response = await fetch(`${url}/rest/v1/ysfm_kv?on_conflict=key`, {
    method: 'POST',
    headers: { ...supabaseHeaders(key), 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({ key: `station/listeners/${sessionId}`, value: { countryCode, lastSeen: now }, updated_at: now }),
    cache: 'no-store',
  })
  if (!response.ok) throw new Error(`Listener heartbeat failed: ${response.status}`)
}

export async function removeLiveListener(sessionId: string) {
  const { url, key } = supabaseConfig()
  const response = await fetch(`${url}/rest/v1/ysfm_kv?key=eq.${encodeURIComponent(`station/listeners/${sessionId}`)}`, {
    method: 'DELETE',
    headers: { ...supabaseHeaders(key), Prefer: 'return=minimal' },
    cache: 'no-store',
  })
  if (!response.ok) throw new Error(`Listener removal failed: ${response.status}`)
}

export async function getLiveListenerStats() {
  const { url, key } = supabaseConfig()
  const headers = { ...supabaseHeaders(key), Accept: 'application/json' }
  const pattern = encodeURIComponent('station/listeners/%')
  const response = await fetch(`${url}/rest/v1/ysfm_kv?select=key,value&key=like.${pattern}`, { headers, cache: 'no-store' })
  if (!response.ok) throw new Error(`Listener stats failed: ${response.status}`)
  const rows = await response.json() as Array<{ key: string; value: { countryCode?: string; lastSeen?: string } }>
  const cutoff = Date.now() - 90_000
  const active: typeof rows = []
  const stale: string[] = []
  for (const row of rows) {
    const lastSeen = Date.parse(row.value?.lastSeen ?? '')
    if (!Number.isFinite(lastSeen) || lastSeen < cutoff) stale.push(row.key)
    else active.push(row)
  }
  await Promise.all(stale.map(keyName => fetch(`${url}/rest/v1/ysfm_kv?key=eq.${encodeURIComponent(keyName)}`, { method: 'DELETE', headers, cache: 'no-store' })))
  const byCountry: Record<string, number> = {}
  for (const row of active) {
    const raw = (row.value?.countryCode ?? 'XX').toUpperCase()
    const code = /^[A-Z]{2}$/.test(raw) ? raw : 'XX'
    byCountry[code] = (byCountry[code] ?? 0) + 1
  }
  return { total: active.length, byCountry: Object.entries(byCountry).map(([countryCode, count]) => ({ countryCode, count })).sort((a, b) => b.count - a.count) }
}

let mediaStorageCache: { value: { bucket: string; fileCount: number; totalBytes: number }; expiresAt: number } | null = null

export async function getMediaStorageStats() {
  if (mediaStorageCache && mediaStorageCache.expiresAt > Date.now()) return mediaStorageCache.value
  const { url, key } = supabaseConfig()
  let totalBytes = 0
  let fileCount = 0
  for (let offset = 0; offset < 5000; offset += 1000) {
    const response = await fetch(`${url}/storage/v1/object/list/ysfm-media`, {
      method: 'POST',
      headers: { ...supabaseHeaders(key), 'Content-Type': 'application/json' },
      body: JSON.stringify({ prefix: '', limit: 1000, offset, sortBy: { column: 'name', order: 'asc' } }),
      cache: 'no-store',
    })
    if (!response.ok) throw new Error(`Storage stats failed: ${response.status}`)
    const objects = await response.json() as Array<{ name?: string; metadata?: { size?: number | string } }>
    for (const object of objects) {
      if (!object.name) continue
      fileCount++
      totalBytes += Number(object.metadata?.size ?? 0) || 0
    }
    if (objects.length < 1000) break
  }
  const value = { bucket: 'ysfm-media', fileCount, totalBytes }
  mediaStorageCache = { value, expiresAt: Date.now() + 60_000 }
  return value
}
