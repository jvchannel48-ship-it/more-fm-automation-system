import 'server-only'
import { getSettings, readJson, SETTINGS_PATH, STATE_PATH, writeJson } from './storage'
import { isOffAir, languageForSlot, nextSignOn, programAt, type Artist, type Program } from './schedule'
import type { AdminStatus, NowResponse, Track, StationSettings } from './types'

const API_BASE = 'https://betadash-api-swordslush-production.up.railway.app/mp3juice/api'
const CROSSFADE_SECONDS = 8
const ARTIST_WINDOW_MS = 60 * 60 * 1000
const FILL_LOCK_MS = 45_000

const jingleDurationCache = new Map<string, number>()

/** Read the actual MPEG frame duration so station IDs are never cut off by a guessed slot length. */
function parseMp3Duration(bytes: Uint8Array): number {
  let offset = 0
  if (bytes.length >= 10 && bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) {
    offset = 10 + ((bytes[6] & 0x7f) << 21) + ((bytes[7] & 0x7f) << 14) + ((bytes[8] & 0x7f) << 7) + (bytes[9] & 0x7f)
  }
  let seconds = 0
  let frames = 0
  while (offset + 4 <= bytes.length) {
    const h = (bytes[offset] << 24) | (bytes[offset + 1] << 16) | (bytes[offset + 2] << 8) | bytes[offset + 3]
    if ((h >>> 21) !== 0x7ff) { offset++; continue }
    const version = (h >>> 19) & 3
    const layer = (h >>> 17) & 3
    const bitrateIndex = (h >>> 12) & 15
    const sampleIndex = (h >>> 10) & 3
    if (version === 1 || layer !== 1 || bitrateIndex === 0 || bitrateIndex === 15 || sampleIndex === 3) { offset++; continue }
    const mpeg1 = version === 3
    const bitrates = mpeg1
      ? [0,32,40,48,56,64,80,96,112,128,160,192,224,256,320]
      : [0,8,16,24,32,40,48,56,64,80,96,112,128,144,160]
    const baseRates = [44100,48000,32000]
    const sampleRate = baseRates[sampleIndex] / (version === 2 ? 2 : version === 0 ? 4 : 1)
    const bitrate = bitrates[bitrateIndex]
    const padding = (h >>> 9) & 1
    const frameLength = Math.floor((mpeg1 ? 144 : 72) * bitrate * 1000 / sampleRate) + padding
    if (frameLength < 24 || offset + frameLength > bytes.length) { offset++; continue }
    seconds += (mpeg1 ? 1152 : 576) / sampleRate
    frames++
    offset += frameLength
  }
  return frames > 0 ? seconds : 0
}

async function getJingleDuration(path: string, fallback: number): Promise<number> {
  const cached = jingleDurationCache.get(path)
  if (cached) return cached
  try {
    const host = process.env.VERCEL_URL || 'more-fm-automation-system-rn2g-five.vercel.app'
    const response = await fetch(`https://${host}${path}`, { cache: 'force-cache', signal: AbortSignal.timeout(7000) })
    if (!response.ok) return fallback
    const bytes = new Uint8Array(await response.arrayBuffer())
    const duration = parseMp3Duration(bytes)
    if (duration > 0) {
      jingleDurationCache.set(path, duration)
      return duration + 5
    }
  } catch (error) {
    console.error('[morefm] Could not read station jingle duration', error)
  }
  return fallback + 5
}

type DzmmWindow = { startAt: number; endAt: number }
let dzmmStreamCache: { url: string; expiresAt: number } | null = null

function dzmmWindow(now: number): DzmmWindow | null {
  const local = new Date(now + 8 * 60 * 60 * 1000)
  const day = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate())
  const minuteOfDay = local.getUTCHours() * 60 + local.getUTCMinutes()
  // Night DZMM relay: 10:01 PM through 11:00 PM Manila time.
  // At exactly 11:01 PM the normal YS FM music queue resumes.
  if (minuteOfDay >= 22 * 60 + 1 && minuteOfDay < 23 * 60 + 1) {
    return {
      startAt: day + (22 * 60 + 1) * 60000 - 8 * 60 * 60 * 1000,
      endAt: day + (23 * 60 + 1) * 60000 - 8 * 60 * 60 * 1000,
    }
  }
  if (minuteOfDay >= 6 * 60 + 1 && minuteOfDay <= 7 * 60) {
    return {
      startAt: day + (6 * 60 + 1) * 60000 - 8 * 60 * 60 * 1000,
      endAt: day + (7 * 60 + 1) * 60000 - 8 * 60 * 60 * 1000,
    }
  }
  return null
}

async function getDzmmStreamUrl(): Promise<string> {
  if (dzmmStreamCache && dzmmStreamCache.expiresAt > Date.now()) return dzmmStreamCache.url
  const fallback = 'https://us1.amfmph.com:8852/live'
  try {
    const response = await fetch('https://de1.api.radio-browser.info/json/stations/search?name=DZMM&countrycode=PH&hidebroken=true&limit=20&order=clickcount&reverse=true', {
      headers: { 'User-Agent': 'YSFM1071/1.0 (radio station directory lookup)' },
      signal: AbortSignal.timeout(7000),
      cache: 'no-store',
    })
    if (response.ok) {
      const stations = await response.json() as Array<{ name?: string; countrycode?: string; url_resolved?: string; url?: string }>
      const matches = stations.filter(s => /dzmm/i.test(s.name ?? '') && (s.countrycode ?? '').toUpperCase() === 'PH')
      const selected = matches.find(s => /radyo patrol|630/i.test(s.name ?? '')) ?? matches[0]
      const candidate = selected?.url_resolved || selected?.url
      if (candidate && /^https:\/\//i.test(candidate)) {
        dzmmStreamCache = { url: candidate, expiresAt: Date.now() + 15 * 60 * 1000 }
        return candidate
      }
    }
  } catch (error) {
    console.error('[morefm] Radio Browser DZMM lookup failed; using fallback stream', error)
  }
  dzmmStreamCache = { url: fallback, expiresAt: Date.now() + 2 * 60 * 1000 }
  return fallback
}


interface HistoryEntry {
  id: string
  key: string
  artist: string
  t: number
}

interface StationState {
  tracks: Track[]
  songCount: number
  history: HistoryEntry[]
  fillingUntil: number
  songsSinceJingle?: number
  songsSinceTimeCheck?: number
  nextJingle?: 'calabanga' | 'dreamtrack' | 'yuanhong'
  pendingRequests?: { artist: string; title: string; createdAt: number }[]
}

const EMPTY_STATE: StationState = { tracks: [], songCount: 0, history: [], fillingUntil: 0, songsSinceJingle: 0, songsSinceTimeCheck: 0, pendingRequests: [] }

interface SearchItem {
  id: string
  title: string
  url: string
  duration: string
  artist?: string
  uploader?: string
  channel?: string
  description?: string
}

const AI_RULE =
  /\bai\b|a\.i\.|artificial intelligence|ai[- ]?(?:song|music|cover|remix|version|voice|vocal|generated)|suno|udio|elevenlabs|voice ?clon|cloned|\bclone\b|deepfake|synthetic|generated|remake|re-?imagined|\bcover\b|covered by|tribute|version|parody|impersonat|soundalike|voice conversion/i

const ROCK_RULE = /rock|metal|punk|grunge|emo\b|screamo|hardcore|headbang/i

// Strictly reject live concert and stage-performance recordings using all provider metadata.
const LIVE_CONCERT_RULE = /\blive\s+(?:concert|performance|recording|version|show|on[ -]?stage|at\s+|from\s+)|\bconcert\b|\bin concert\b|\baudience\s+(?:cheering|applause|singing)\b|\bstage\s+performance\b/i

const QUALITY_RULE =
  /karaoke|instrumental|minus one|full album|nonstop|non-stop|medley|reaction|tutorial|remix|sped ?up|slowed|nightcore|8d|reverb|bass ?boost|mashup|playlist|compilation|1 hour|loop|ringtone|lesson|chords|piano|guitar|violin|saxophone|acoustic|sing-?along|with lyrics in/i

const FOREIGN_RULE =
  /espa[nñ]ol|spanish|en español|portugu|italiano|fran[cç]ais|deutsch|german version|korean|k-?pop|japanese|j-?pop|chinese|mandarin|cantonese|thai|vietnam|indonesia|malay|hindi|bollywood|arabic|turkish|russian|bisaya|cebuano|ilocano|subtitulado|traducida|legendado|letra/i

const NON_LATIN = /[^\u0000-\u024F\u2000-\u206F\u20A0-\u20CF\u2100-\u214F]/

function parseDuration(value: string): number {
  const parts = value.split(':').map(Number)
  if (parts.some(Number.isNaN)) return 0
  return parts.reduce((acc, n) => acc * 60 + n, 0)
}

function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function songKey(title: string, artist = '') {
  return normalize(title.replace(/\(.*?\)|\[.*?\]/g, ' '))
    .replace(/\b(official|music|video|lyric|lyrics|audio|remastered|remaster|hd|hq|4k|with|mv)\b/g, ' ')
    .split(' ')
    .filter(Boolean)
    .sort()
    .join(' ') + (artist ? `::${normalize(artist)}` : '')
}

/** Reject AI-marked results using every text field exposed by the search provider. */
function isAIResult(item: SearchItem) {
  return AI_RULE.test([item.title, item.artist, item.uploader, item.channel, item.description, item.url].filter(Boolean).join(' '))
}

function isLiveConcertResult(item: SearchItem) {
  return LIVE_CONCERT_RULE.test([item.title, item.artist, item.uploader, item.channel, item.description, item.url].filter(Boolean).join(' '))
}

/** Strict gatekeeper: original recording by the scheduled artist, English/Tagalog only, no AI, no rock. */
function isAllowed(title: string, artist: Artist, allowSlowRock = false) {
  if (NON_LATIN.test(title)) return false
  const heavyRockRule = /hard rock|heavy metal|death metal|black metal|thrash|punk rock|grunge|screamo|hardcore|metalcore|emo rock/i
  if (AI_RULE.test(title) || (allowSlowRock ? heavyRockRule.test(title) : ROCK_RULE.test(title))) return false
  if (QUALITY_RULE.test(title) || FOREIGN_RULE.test(title)) return false
  // BetaDash search is already scoped by the selected artist/query. Do not require
  // the artist name to appear in the video title; providers often omit it there.
  return true
}

function shuffle<T>(list: T[]): T[] {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

async function fetchJson<T>(url: string, timeoutMs: number): Promise<T | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs), cache: 'no-store' })
    if (!res.ok) return null
    return (await res.json()) as T
  } catch {
    return null
  }
}

function eligibleArtists(pool: Artist[], history: HistoryEntry[], now: number) {
  // Use the complete configured artist pool without hourly/recent artist caps.
  return shuffle([...new Map(pool.map((a) => [a.name, a])).values()])
}

function philippineDayStart(timestamp: number) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date(timestamp))
  const part = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0)
  return Date.UTC(part('year'), part('month') - 1, part('day')) - 8 * 60 * 60 * 1000
}

async function findSong(program: Program, songCount: number, history: HistoryEntry[], now: number, remixMode = false, customArtists: StationSettings['customArtists'] = [], djYuanHongMode = false, stationArtistsOnly = false) {
  if (remixMode) return findRemixSong(history, djYuanHongMode, now, Boolean(program.christmasOnly));
  const language = languageForSlot(program, songCount)
  const playedIds = new Set(history.map((h) => h.id))
  const playedKeys = new Set(history.map((h) => h.key))
  // DJ mode adds a title-only daily lock (Philippine time), catching duplicate uploads
  // even when BetaDash returns a different provider ID or artist suffix.
  const playedTodayTitles = djYuanHongMode
    ? new Set(history.filter((h) => h.t >= philippineDayStart(now)).map((h) => h.key.split('::')[0]))
    : new Set<string>()
  const customPool=(customArtists??[]).filter(a=>a.language===language).map(a=>({name:a.name,match:a.name.toLowerCase(),language:a.language}))
  const candidatesArtists = eligibleArtists(stationArtistsOnly && customPool.length ? customPool : [...program.pools[language],...customPool], history, now)
  const variants = program.variants[language]

  for (const artist of candidatesArtists) {
    const variant = variants[Math.floor(Math.random() * variants.length)] ?? ''
    const data = await fetchJson<{ items?: SearchItem[] }>(
      `${API_BASE}?search=${encodeURIComponent((artist.searchQuery || `${artist.name} ${variant}`).trim())}`,
      15_000,
    )
    const candidates = (data?.items ?? []).filter((item) => {
      const seconds = parseDuration(item.duration ?? '')
      if (seconds < 120 || seconds > 420) return false
      if (isAIResult(item) || isLiveConcertResult(item) || !isAllowed(item.title, artist, Boolean(program.slowRockOnly))) return false
      // During December, accept only clearly Filipino/Tagalog Christmas song titles.
      if (program.christmasOnly && !/pasko|pamasko|himig ng pasko|sana ngayong pasko|pasko na sinta ko|araw-araw pasko/i.test(item.title)) return false
      return !playedIds.has(item.id) && !playedKeys.has(songKey(item.title, artist.name)) && !playedTodayTitles.has(songKey(item.title))
    })

    for (const item of shuffle(candidates.slice(0, 10)).slice(0, 2)) {
      const dl = await fetchJson<{ downloadUrl?: string }>(
        `${API_BASE}?download=${encodeURIComponent(item.url)}&type=mp3`,
        30_000,
      )
      if (dl?.downloadUrl) {
        return {
          id: item.id,
          key: songKey(item.title, artist.name),
          artist: artist.name,
          title: item.title,
          src: dl.downloadUrl,
          duration: parseDuration(item.duration),
        }
      }
    }
  }
  return null
}


async function findRemixSong(history: HistoryEntry[], djYuanHongMode = false, now = Date.now(), christmasOnly = false) {
  const playedIds = new Set(history.map((h) => h.id))
  const playedKeys = new Set(history.map((h) => h.key))
  const playedTodayTitles = djYuanHongMode
    ? new Set(history.filter((h) => h.t >= philippineDayStart(now)).map((h) => h.key.split('::')[0]))
    : new Set<string>()
  // Search specifically for upbeat Filipino OPM remixes; do not fall back to ordinary disco recordings.
  const queries = christmasOnly
    ? ['Tagalog Christmas techno dance remix', 'OPM Christmas disco remix Tagalog', 'Jose Mari Chan Christmas dance remix']
    : ['Tagalog OPM good vibes techno dance remix', 'Pinoy OPM upbeat disco remix', 'Filipino Tagalog dance remix OPM hits', 'Tagalog OPM party techno remix']
  for (const query of queries) {
    const data = await fetchJson<{ items?: SearchItem[] }>(`${API_BASE}?search=${encodeURIComponent(query)}`, 15000)
    const candidates = shuffle((data?.items ?? []).filter((item) => {
      const seconds = parseDuration(item.duration ?? '')
      const title = item.title ?? ''
      const metadata = [title, item.artist, item.uploader, item.channel, item.description, item.url].filter(Boolean).join(' ')
      if (seconds < 120 || seconds > 480 || NON_LATIN.test(title)) return false
      if (AI_RULE.test(metadata) || LIVE_CONCERT_RULE.test(metadata) || ROCK_RULE.test(metadata)) return false
      // Require both an explicit remix label and a dance style; original recordings are excluded.
      if (!/\b(remix|remixed|dj mix)\b/i.test(title)) return false
      if (!/\b(techno|disco|dance)\b/i.test(title)) return false
      return !playedIds.has(item.id) && !playedKeys.has(songKey(title, item.artist || 'Remix DJ')) && !playedTodayTitles.has(songKey(title))
    })).slice(0, 8)
    for (const item of candidates) {
      const dl = await fetchJson<{ downloadUrl?: string }>(`${API_BASE}?download=${encodeURIComponent(item.url)}&type=mp3`, 30000)
      if (dl?.downloadUrl) return { id:item.id, key:songKey(item.title, item.artist || 'Remix DJ'), title:item.title, artist:item.artist || 'Remix DJ', src:dl.downloadUrl, duration:parseDuration(item.duration) }
    }
  }
  return null
}
async function findRequestedSong(request: { artist: string; title: string }, history: HistoryEntry[]) {
  const playedIds = new Set(history.map((h) => h.id))
  const playedKeys = new Set(history.map((h) => h.key))
  const query = `${request.artist} ${request.title}`
  const data = await fetchJson<{ items?: SearchItem[] }>(
    `${API_BASE}?search=${encodeURIComponent(query)}`,
    15_000,
  )
  const wantedTitle = normalize(request.title)
  const candidates = (data?.items ?? []).filter((item) => {
    const seconds = parseDuration(item.duration ?? '')
    const normalizedTitle = normalize(item.title ?? '')
    if (seconds < 120 || seconds > 420) return false
    if (!normalizedTitle.includes(wantedTitle)) return false
    if (isAIResult(item) || isLiveConcertResult(item) || !isAllowed(item.title, { name: request.artist, match: normalize(request.artist), language: 'english' })) return false
    return !playedIds.has(item.id) && !playedKeys.has(songKey(item.title, request.artist))
  })
  for (const item of candidates.slice(0, 5)) {
    const dl = await fetchJson<{ downloadUrl?: string }>(
      `${API_BASE}?download=${encodeURIComponent(item.url)}&type=mp3`,
      30_000,
    )
    if (dl?.downloadUrl) {
      return {
        id: item.id,
        key: songKey(item.title, request.artist),
        artist: request.artist,
        title: item.title,
        src: dl.downloadUrl,
        duration: parseDuration(item.duration),
      }
    }
  }
  return null
}

export async function queueSongRequest(artist: string, title: string) {
  const now = Date.now()
  const { state } = await loadState(now)
  state.pendingRequests ??= []
  const duplicate = state.pendingRequests.some(
    (item) => normalize(item.artist) === normalize(artist) && normalize(item.title) === normalize(title),
  )
  if (duplicate) return { queued: true, duplicate: true }
  // Keep the song currently playing. The request takes the next slot after it.
  state.tracks = state.tracks.filter((track) => track.startAt <= now && trackEnd(track) > now)
  state.pendingRequests.push({ artist, title, createdAt: now })
  await writeJson(STATE_PATH, state)
  return { queued: true, duplicate: false }
}

function trackEnd(track: Track) {
  return track.startAt + track.duration * 1000
}

function nextStart(state: StationState, now: number) {
  const last = state.tracks.at(-1)
  if (!last) return now
  return Math.max(now, trackEnd(last) - last.fadeOut * 1000)
}

async function fill(state: StationState, now: number, remixMode = false, customArtists: StationSettings['customArtists'] = [], autoAddArtistNames = false, djYuanHongMode = false, includeJingle = true, stationArtistsOnly = false, jingleOptions = { dreamtrack: true, calabanga: true }) {
  let guard = 0
  while (state.tracks.filter((t) => t.startAt > now).length < 1 && guard++ < 3) {
    const startAt = nextStart(state, now)
    if (isOffAir(startAt)) break
    const program = programAt(startAt, state.songCount)
    const fadeIn = state.tracks.at(-1)?.fadeOut ?? 0

    // Insert one shared Christopher-US time check after every two completed music tracks.
    if ((state.songsSinceTimeCheck ?? 0) >= 2) {
      const previous = state.tracks.at(-1)
      if (previous) previous.fadeOut = 0
      const timeCheckStart = previous ? trackEnd(previous) : startAt
      state.tracks.push({
        uid: `ysfm-time-check-${timeCheckStart}`,
        src: `/api/time-check?at=${timeCheckStart}`,
        title: 'YS FM TIME CHECK',
        artist: 'Christopher (US) · Edge TTS',
        startAt: timeCheckStart,
        duration: 7,
        fadeIn: 0,
        fadeOut: 0,
      })
      state.songsSinceTimeCheck = 0
      continue
    }

    // Rotate all enabled YS FM station IDs after every two songs.
    if (includeJingle && (state.songsSinceJingle ?? 0) >= 2) {
      const previous = state.tracks.at(-1)
      if (previous) previous.fadeOut = 0
      const jingleStart = previous ? trackEnd(previous) : startAt
      const enabledJingles: Array<'calabanga' | 'dreamtrack' | 'yuanhong'> = [
        ...(jingleOptions.calabanga ? ['calabanga' as const] : []),
        ...(jingleOptions.dreamtrack ? ['dreamtrack' as const] : []),
        'yuanhong',
      ]
      const preferred = state.nextJingle ?? 'dreamtrack'
      const foundIndex = enabledJingles.indexOf(preferred)
      const selectedIndex = foundIndex >= 0 ? foundIndex : 0
      const jingle = enabledJingles[selectedIndex]
      const jingleFiles = {
        dreamtrack: {
          src: '/%23DreamTrackAI%20107.1%20YS%20FM%20YOUR%20HOME%20OF%20ROMANTIC%20MUSIC.mp3',
          title: 'DreamTrackAI 107.1 YS FM YOUR HOME OF ROMANTIC MUSIC',
        },
        calabanga: {
          src: '/107.1%20YS%20FM%20CALABANGGA%20jingle.mp3',
          title: '107.1 YS FM CALABANGGA',
        },
        yuanhong: {
          src: '/%23DreamTrackAI%20Dj%20Yuan%20Hong%20from%20107.1%20YS%20FM%20no%20voice%20just%20playing%20your%20romantic%20and%20the%20best%20music.mp3',
          title: 'DreamTrackAI DJ Yuan Hong · 107.1 YS FM',
        },
      }
      const selected = jingleFiles[jingle]
      const jingleDuration = await getJingleDuration(selected.src, 10.104)
      state.tracks.push({
        uid: `ysfm-${jingle}-jingle-${jingleStart}`,
        src: selected.src,
        title: selected.title,
        artist: 'YS FM Station Jingle',
        startAt: jingleStart,
        duration: jingleDuration,
        fadeIn: 0,
        fadeOut: 0,
      })
      state.nextJingle = enabledJingles[(selectedIndex + 1) % enabledJingles.length]
      state.songsSinceJingle = 0
      continue
    }

    const request = state.pendingRequests?.[0]
    const requestedSong = request ? await findRequestedSong(request, state.history) : null
    const song = requestedSong ?? (await findSong(program, state.songCount, state.history, startAt, remixMode, customArtists, djYuanHongMode, stationArtistsOnly))
    if (!song) break
    if (requestedSong) state.pendingRequests?.shift()
    // Song lookup can take several seconds; never schedule a fresh start in the past.
    const songStart = Math.max(startAt, Date.now() - (state.tracks.length === 0 ? 0 : 60_000))
    state.tracks.push({
      uid: `${song.id}-${songStart}`,
      src: song.src,
      title: song.title,
      artist: song.artist,
      startAt: songStart,
      duration: song.duration,
      fadeIn,
      fadeOut: CROSSFADE_SECONDS,
    })
    state.history.push({ id: song.id, key: song.key, artist: song.artist, t: songStart })
    if (autoAddArtistNames && song.artist && song.artist !== 'Remix DJ') {
      const list = customArtists ?? []
      if (!list.some(a => normalize(a.name) === normalize(song.artist))) {
        const language = languageForSlot(program, state.songCount)
        list.push({ name: song.artist, genre: 'Auto-added', language })
        customArtists = list
        await writeJson(SETTINGS_PATH, { ...(await getSettings()), customArtists })
      }
    }
    state.songCount++
    state.songsSinceJingle = (state.songsSinceJingle ?? 0) + 1
    state.songsSinceTimeCheck = (state.songsSinceTimeCheck ?? 0) + 1
  }
}

async function loadState(now: number, statePath = STATE_PATH) {
  const state: StationState = { ...EMPTY_STATE, ...(await readJson<Partial<StationState>>(statePath, {})) }
  let durationUpdated = false
  // Remove any previously queued station IDs/jingles and bring the next music track forward.
  for (let i = 0; i < state.tracks.length; i++) {
    const track = state.tracks[i]
    if (track.uid.startsWith('ysfm-') && track.uid.includes('-jingle-')) {
      const nextMusic = state.tracks.slice(i + 1).find((candidate) => !(candidate.uid.startsWith('ysfm-') && candidate.uid.includes('-jingle-')))
      if (nextMusic) nextMusic.startAt = Math.min(nextMusic.startAt, track.startAt)
    }
  }
  state.tracks = state.tracks.filter((track) => !(track.uid.startsWith('ysfm-') && track.uid.includes('-jingle-')))
  // Retain compatibility for any non-jingle queued items.
  for (let i = 0; i < state.tracks.length; i++) {
    const track = state.tracks[i]
    if (!track.uid.startsWith('ysfm-') || !track.uid.includes('-jingle-')) continue
    const durationPath = track.uid.startsWith('ysfm-calabanga-jingle-')
      ? '/107.1%20YS%20FM%20CALABANGGA%20jingle.mp3'
      : track.uid.startsWith('ysfm-yuanhong-jingle-')
        ? '/%23DreamTrackAI%20Dj%20Yuan%20Hong%20from%20107.1%20YS%20FM%20no%20voice%20just%20playing%20your%20romantic%20and%20the%20best%20music.mp3'
        : '/%23DreamTrackAI%20107.1%20YS%20FM%20YOUR%20HOME%20OF%20ROMANTIC%20MUSIC.mp3'
    const actualDuration = await getJingleDuration(durationPath, track.duration)
    if (actualDuration > track.duration) {
      const extraMs = (actualDuration - track.duration) * 1000
      track.duration = actualDuration
      // Shift any queued item after this jingle so the next song cannot start early.
      for (let j = i + 1; j < state.tracks.length; j++) {
        if (state.tracks[j].startAt >= track.startAt + track.duration * 1000 - extraMs) {
          state.tracks[j].startAt += extraMs
        }
      }
      durationUpdated = true
    }
  }
  const before = state.tracks.length
  state.tracks = state.tracks.filter((t) => trackEnd(t) >= now - 1000)
  // Keep the complete play history so a song cannot repeat in a later rotation.
  return { state, changed: durationUpdated || state.tracks.length !== before }
}

export async function getNowPlaying(deferQueueFill = false): Promise<NowResponse> {
  const now = Date.now()
  const dzmmSlot = dzmmWindow(now)
  if (dzmmSlot) {
    const settings = await getSettings()
    if (settings.broadcastEnabled) {
      const stream = await getDzmmStreamUrl()
      return {
        serverTime: Date.now(),
        offAir: false,
        nextOnAir: null,
        tracks: [{
          uid: `dzmm-radyo-patrol-${dzmmSlot.startAt}`,
          title: 'DZMM Radyo Patrol 630',
          artist: 'Live Radio',
          src: stream,
          startAt: dzmmSlot.startAt,
          duration: (dzmmSlot.endAt - dzmmSlot.startAt) / 1000,
          fadeIn: 0,
          fadeOut: 0,
          liveStream: true,
        }],
      }
    }
  }
  const [{ state, changed }, settings, stationMusic] = await Promise.all([
    loadState(now),
    getSettings(),
    readJson<Record<string, StationSettings['customArtists']>>('station/music-rotation.json', {}),
  ])
  const manilaArtists = stationMusic.manila ?? []
  const hasManilaSetup = manilaArtists.length > 0
  const offAir = isOffAir(now) || !settings.broadcastEnabled

  if (offAir) {
    if (state.tracks.length > 0) {
      state.tracks = []
      await writeJson(STATE_PATH, state)
    }
    return {
      serverTime: Date.now(),
      offAir: true,
      nextOnAir: settings.broadcastEnabled ? nextSignOn(now) : null,
      tracks: [],
    }
  }

  if (!deferQueueFill) {
    const needsFill = state.tracks.filter((t) => t.startAt > now).length < 1
    if (needsFill && state.fillingUntil < now) {
      state.fillingUntil = now + FILL_LOCK_MS
      await writeJson(STATE_PATH, state)
      try {
        await fill(state, now, settings.remixMode, hasManilaSetup ? manilaArtists : settings.customArtists, hasManilaSetup ? false : settings.autoAddArtistNames, settings.djYuanHongMode, false, hasManilaSetup, { dreamtrack: false, calabanga: false })
      } finally {
        state.fillingUntil = 0
        await writeJson(STATE_PATH, state)
      }
    } else if (changed) {
      await writeJson(STATE_PATH, state)
    }
  } else if (changed) {
    await writeJson(STATE_PATH, state)
  }

  return { serverTime: Date.now(), offAir: false, nextOnAir: null, tracks: state.tracks }
}

/** Fill the main station queue after the API has already returned to listeners. */
export async function prepareNowPlayingQueue() {
  const now = Date.now()
  if (dzmmWindow(now)) return
  const [{ state }, settings, stationMusic] = await Promise.all([
    loadState(now),
    getSettings(),
    readJson<Record<string, StationSettings['customArtists']>>('station/music-rotation.json', {}),
  ])
  if (isOffAir(now) || !settings.broadcastEnabled) return
  const manilaArtists = stationMusic.manila ?? []
  const hasManilaSetup = manilaArtists.length > 0
  const needsFill = state.tracks.filter((track) => track.startAt > now).length < 1
  if (!needsFill || state.fillingUntil >= now) return
  state.fillingUntil = now + FILL_LOCK_MS
  await writeJson(STATE_PATH, state)
  try {
    await fill(state, now, settings.remixMode, hasManilaSetup ? manilaArtists : settings.customArtists, hasManilaSetup ? false : settings.autoAddArtistNames, settings.djYuanHongMode, false, hasManilaSetup, { dreamtrack: false, calabanga: false })
  } finally {
    state.fillingUntil = 0
    await writeJson(STATE_PATH, state)
  }
}

/** Prepare the next YS FM music item after the DZMM relay, outside the API response path. */
export async function prepareDzmmResumeQueue() {
  const now = Date.now()
  const dzmmSlot = dzmmWindow(now)
  if (!dzmmSlot) return
  const settings = await getSettings()
  if (!settings.broadcastEnabled) return
  const [{ state }, stationMusic] = await Promise.all([
    loadState(now),
    readJson<Record<string, StationSettings['customArtists']>>('station/music-rotation.json', {}),
  ])
  const resumeQueued = state.tracks.some((track) => track.startAt >= dzmmSlot.endAt)
  if (resumeQueued || state.fillingUntil >= now) return
  state.tracks = state.tracks.filter((track) => track.startAt >= dzmmSlot.endAt)
  state.fillingUntil = now + FILL_LOCK_MS
  await writeJson(STATE_PATH, state)
  const manilaArtists = stationMusic.manila ?? []
  const hasManilaSetup = manilaArtists.length > 0
  try {
    await fill(
      state,
      dzmmSlot.endAt,
      settings.remixMode,
      hasManilaSetup ? manilaArtists : settings.customArtists,
      hasManilaSetup ? false : settings.autoAddArtistNames,
      settings.djYuanHongMode,
      false,
      hasManilaSetup,
      { dreamtrack: false, calabanga: false },
    )
  } finally {
    state.fillingUntil = 0
    await writeJson(STATE_PATH, state)
  }
}

export async function getAdminStatus(): Promise<AdminStatus> {
  const now = Date.now()
  const [{ state }, settings] = await Promise.all([loadState(now), getSettings()])
  const hourArtists = new Set(state.history.filter((h) => h.t > now - ARTIST_WINDOW_MS).map((h) => h.artist))
  return {
    ...settings,
    songsThisWeek: state.history.length,
    artistsThisHour: hourArtists.size,
    queued: state.tracks.filter((t) => t.startAt > now).length,
  }
}

export async function refreshQueue() {
  const now = Date.now()
  const { state } = await loadState(now)
  // Keep only the song on air; the next request picks a fresh upcoming song.
  state.tracks = state.tracks.filter((t) => t.startAt <= now)
  state.fillingUntil = 0
  await writeJson(STATE_PATH, state)
}


// Independent station rotations. Manila shares the existing 107.1 rotation;
// Cebu and Davao share their own sequential rotation; Naga has an isolated history.
export async function getNowPlayingForStation(stationId: 'manila' | 'naga' | 'cebu' | 'davao'): Promise<NowResponse> {
  const now = Date.now()
  const statePath = stationId === 'manila' ? STATE_PATH : stationId === 'naga' ? 'station/state-naga.json' : 'station/state-cebu-davao.json'
  const { state } = await loadState(now, statePath)
  const settings = await getSettings()
  const stationMusic = await readJson<Record<string, StationSettings['customArtists']>>('station/music-rotation.json', {})
  const stationArtists = stationMusic[stationId === 'davao' ? 'cebu' : stationId] ?? []
  const hasStationSetup = stationArtists.length > 0
  const offAir = isOffAir(now) || !settings.broadcastEnabled
  if (offAir) {
    if (state.tracks.length) { state.tracks = []; await writeJson(statePath, state) }
    return { serverTime: Date.now(), offAir: true, nextOnAir: settings.broadcastEnabled ? nextSignOn(now) : null, tracks: [] }
  }
  const needsFill = state.tracks.filter(t => t.startAt > now).length < 1
  if (needsFill && state.fillingUntil < now) {
    state.fillingUntil = now + FILL_LOCK_MS
    await writeJson(statePath, state)
    await fill(state, now, settings.remixMode, hasStationSetup ? stationArtists : settings.customArtists, false, settings.djYuanHongMode, false, hasStationSetup)
    state.fillingUntil = 0
    await writeJson(statePath, state)
  }
  return { serverTime: Date.now(), offAir: false, nextOnAir: null, tracks: state.tracks }
}
