import { type NextRequest, NextResponse } from 'next/server'
import { isAdmin } from '@/lib/auth'
import { getAdminStatus, refreshQueue } from '@/lib/station'
import { getSettings, SETTINGS_PATH, writeJson } from '@/lib/storage'

function cleanHttpsUrl(value: unknown, fallback: string) { if (typeof value !== 'string' || value.length > 500) return fallback; try { const parsed = new URL(value); return parsed.protocol === 'https:' ? parsed.toString() : fallback } catch { return fallback } }

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json(await getAdminStatus())
}

export async function PUT(request: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const body = (await request.json().catch(() => ({}))) as { broadcastEnabled?: unknown; remixMode?: unknown; fullBass?: unknown; staticSoundEnabled?: unknown; staticSoundWatts?: unknown; autoPost?: unknown; whatsNew?: unknown; screenBannerEnabled?: unknown; screenBanners?: unknown; customArtists?: unknown; cloudflareVerification?: unknown; autoAddArtistNames?: unknown; djYuanHongMode?: unknown; dreamtrackJingleEnabled?: unknown; calabangaJingleEnabled?: unknown; midiokeVersion?: unknown; midiokeApkUrl?: unknown; midiokeWebsiteUrl?: unknown; midiokeRemoteUrl?: unknown }
  const current = await getSettings()
  const next = {
    broadcastEnabled: typeof body.broadcastEnabled === 'boolean' ? body.broadcastEnabled : current.broadcastEnabled,
    remixMode: typeof body.remixMode === 'boolean' ? body.remixMode : current.remixMode,
    fullBass: typeof body.fullBass === 'boolean' ? body.fullBass : current.fullBass,
    staticSoundEnabled: typeof body.staticSoundEnabled === 'boolean' ? body.staticSoundEnabled : current.staticSoundEnabled ?? false,
    staticSoundWatts: [1000, 5000, 10000, 50000, 100000].includes(Number(body.staticSoundWatts)) ? Number(body.staticSoundWatts) : current.staticSoundWatts ?? 100000,
    autoPost: typeof body.autoPost === 'boolean' ? body.autoPost : current.autoPost,
    whatsNew: typeof body.whatsNew === 'string' ? body.whatsNew.slice(0, 5000) : current.whatsNew ?? '',
    screenBannerEnabled: typeof body.screenBannerEnabled === 'boolean' ? body.screenBannerEnabled : current.screenBannerEnabled ?? true,
    screenBanners: Array.isArray(body.screenBanners) ? body.screenBanners.filter((v): v is string => typeof v === 'string' && v.startsWith('data:image/')).slice(0,3) : current.screenBanners ?? [],
    customArtists: Array.isArray(body.customArtists) ? body.customArtists.filter((a:any)=>a&&typeof a.name==='string'&&typeof a.genre==='string'&&(a.language==='english'||a.language==='tagalog')).filter((a:any,i:number,all:any[])=>all.findIndex((b:any)=>b&&typeof b.name==='string'&&b.name.trim().toLowerCase()===a.name.trim().toLowerCase())===i) : current.customArtists ?? [],
    cloudflareVerification: typeof body.cloudflareVerification==='boolean' ? body.cloudflareVerification : current.cloudflareVerification ?? false,
    autoAddArtistNames: typeof body.autoAddArtistNames==='boolean' ? body.autoAddArtistNames : current.autoAddArtistNames ?? false,
    djYuanHongMode: typeof body.djYuanHongMode === 'boolean' ? body.djYuanHongMode : current.djYuanHongMode ?? false,
    dreamtrackJingleEnabled: typeof body.dreamtrackJingleEnabled === 'boolean' ? body.dreamtrackJingleEnabled : current.dreamtrackJingleEnabled ?? true,
    calabangaJingleEnabled: typeof body.calabangaJingleEnabled === 'boolean' ? body.calabangaJingleEnabled : current.calabangaJingleEnabled ?? true,
    midiokeVersion: typeof body.midiokeVersion === 'string' && body.midiokeVersion.trim() ? body.midiokeVersion.trim().slice(0, 30) : current.midiokeVersion ?? '3.3.9',
    midiokeApkUrl: body.midiokeApkUrl !== undefined ? cleanHttpsUrl(body.midiokeApkUrl, current.midiokeApkUrl ?? 'https://midioke-official.vercel.app/download/latest') : current.midiokeApkUrl ?? 'https://midioke-official.vercel.app/download/latest',
    midiokeWebsiteUrl: body.midiokeWebsiteUrl !== undefined ? cleanHttpsUrl(body.midiokeWebsiteUrl, current.midiokeWebsiteUrl ?? 'https://midioke-official.vercel.app') : current.midiokeWebsiteUrl ?? 'https://midioke-official.vercel.app',
    midiokeRemoteUrl: body.midiokeRemoteUrl !== undefined ? cleanHttpsUrl(body.midiokeRemoteUrl, current.midiokeRemoteUrl ?? 'https://midioke-app.vercel.app/remote') : current.midiokeRemoteUrl ?? 'https://midioke-app.vercel.app/remote',
  }
  await writeJson(SETTINGS_PATH, next)
  if (typeof body.dreamtrackJingleEnabled === 'boolean' || typeof body.calabangaJingleEnabled === 'boolean' || typeof body.remixMode === 'boolean') await refreshQueue()
  return NextResponse.json(await getAdminStatus())
}

export async function POST() {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  await refreshQueue()
  return NextResponse.json(await getAdminStatus())
}
