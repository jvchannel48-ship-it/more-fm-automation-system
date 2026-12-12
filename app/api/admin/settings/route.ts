import { type NextRequest, NextResponse } from 'next/server'
import { isAdmin } from '@/lib/auth'
import { getAdminStatus, refreshQueue } from '@/lib/station'
import { getSettings, SETTINGS_PATH, writeJson } from '@/lib/storage'
import { MAX_BASS_BOOST_DB } from '@/lib/types'

const noStore = { headers: { 'Cache-Control': 'no-store, max-age=0' } }

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, ...noStore })
  return NextResponse.json(await getAdminStatus(), noStore)
}

export async function PUT(request: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, ...noStore })
  const body = (await request.json().catch(() => ({}))) as {
    broadcastEnabled?: unknown
    sundayScheduleEnabled?: unknown
    newTagalogOpmEnabled?: unknown
    bassBoostDb?: unknown
    equalizerBands?: unknown
    masterVolume?: unknown
    transmitterWatts?: unknown
    blockedGenres?: unknown
    discoEnabled?: unknown
    rjOfficialAutoEnabled?: unknown
    rjOfficialAutoMessage?: unknown
    rjFmNationwideEnabled?: unknown
    songRequestsEnabled?: unknown
    autoDeletePlayedCache?: unknown
    djChristopherEnabled?: unknown
    djChristopherIntervalMinutes?: unknown
  }
  const current = await getSettings()
  const blockedGenres = Array.isArray(body.blockedGenres)
    ? [...new Set(body.blockedGenres.filter((genre): genre is string => typeof genre === 'string').map((genre) => genre.trim().toLowerCase()).filter(Boolean))].slice(0, 30)
    : current.blockedGenres
  const next = {
    broadcastEnabled: typeof body.broadcastEnabled === 'boolean' ? body.broadcastEnabled : current.broadcastEnabled,
    sundayScheduleEnabled: typeof body.sundayScheduleEnabled === 'boolean'
      ? body.sundayScheduleEnabled
      : current.sundayScheduleEnabled,
    newTagalogOpmEnabled: typeof body.newTagalogOpmEnabled === 'boolean'
      ? body.newTagalogOpmEnabled
      : current.newTagalogOpmEnabled,
    bassBoostDb: typeof body.bassBoostDb === 'number' && Number.isFinite(body.bassBoostDb)
      ? Math.min(MAX_BASS_BOOST_DB, Math.max(0, body.bassBoostDb))
      : current.bassBoostDb,
    equalizerBands: Array.isArray(body.equalizerBands) && body.equalizerBands.length === 7
      ? body.equalizerBands.map((value) => typeof value === 'number' && Number.isFinite(value) ? Math.max(-12, Math.min(12, value)) : 0)
      : current.equalizerBands,
    masterVolume: typeof body.masterVolume === 'number' && Number.isFinite(body.masterVolume)
      ? Math.max(0, Math.min(100, body.masterVolume))
      : current.masterVolume,
    transmitterWatts: body.transmitterWatts === 5000 ? 5000 : body.transmitterWatts === 25000 ? 25000 : current.transmitterWatts,
    blockedGenres,
    discoEnabled: typeof body.discoEnabled === 'boolean' ? body.discoEnabled : current.discoEnabled,
    rjOfficialAutoEnabled: typeof body.rjOfficialAutoEnabled === 'boolean'
      ? body.rjOfficialAutoEnabled
      : current.rjOfficialAutoEnabled,
    rjOfficialAutoMessage: typeof body.rjOfficialAutoMessage === 'string'
      ? body.rjOfficialAutoMessage.trim().slice(0, 500)
      : current.rjOfficialAutoMessage,
    rjFmNationwideEnabled: typeof body.rjFmNationwideEnabled === 'boolean'
      ? body.rjFmNationwideEnabled
      : current.rjFmNationwideEnabled,
    songRequestsEnabled: typeof body.songRequestsEnabled === 'boolean'
      ? body.songRequestsEnabled
      : current.songRequestsEnabled,
    autoDeletePlayedCache: typeof body.autoDeletePlayedCache === 'boolean'
      ? body.autoDeletePlayedCache
      : current.autoDeletePlayedCache,
    djChristopherEnabled: typeof body.djChristopherEnabled === 'boolean' ? body.djChristopherEnabled : current.djChristopherEnabled,
    djChristopherIntervalMinutes: typeof body.djChristopherIntervalMinutes === 'number' && Number.isFinite(body.djChristopherIntervalMinutes)
      ? Math.min(60, Math.max(30, Math.round(body.djChristopherIntervalMinutes)))
      : current.djChristopherIntervalMinutes,
  }
  await writeJson(SETTINGS_PATH, next)
  if ((typeof body.newTagalogOpmEnabled === 'boolean'
    && body.newTagalogOpmEnabled !== current.newTagalogOpmEnabled)
    || (Array.isArray(body.blockedGenres)
      && JSON.stringify(blockedGenres) !== JSON.stringify(current.blockedGenres))
    || (typeof body.discoEnabled === 'boolean' && body.discoEnabled !== current.discoEnabled)
  ) {
    await refreshQueue(true)
  }
  return NextResponse.json(await getAdminStatus(), noStore)
}

export async function POST(request: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, ...noStore })
  await refreshQueue(true)
  return NextResponse.json(await getAdminStatus(), noStore)
}
