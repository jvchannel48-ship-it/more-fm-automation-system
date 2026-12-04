'use client'

import { useEffect, useRef, useState } from 'react'
import { Tv, Play, Pause, Volume2, VolumeX, Maximize, LoaderCircle } from 'lucide-react'

type Channel = { id: string; name: string; group: string; logo: string; url: string }
const playlistCache = new Map<string, Channel[]>()
declare global {
  interface Window { Hls?: any }
}

const officialLiveChannels = [
  { id: 'kapamilya-online-live', name: 'Kapamilya Online Live', network: 'ABS-CBN Entertainment', description: 'Official ABS-CBN entertainment livestreams and programs', url: 'https://www.youtube.com/@abscbnentertainment/live' },
  { id: 'abscbn-news-live', name: 'ABS-CBN News Live', network: 'ABS-CBN News', description: 'Breaking news and special live coverage', url: 'https://www.youtube.com/@abscbnnews/live' },
  { id: 'gma-news-live', name: 'GMA Network Live', network: 'GMA Network', description: 'Official Kapuso Stream and programs', url: 'https://www.youtube.com/@gmanetwork/live' },
  { id: 'gma-integrated-news-live', name: 'GMA Integrated News', network: 'GMA News', description: 'Official news livestreams and coverage', url: 'https://www.youtube.com/@gmanews/live' },
  { id: 'tv5-kapatid-live', name: 'TV5 Kapatid Livestream', network: 'TV5 Philippines', description: 'Official Kapatid Livestream', url: 'https://www.youtube.com/TV5Philippines/live' },
  { id: 'ptv-live', name: 'PTV Philippines Live', network: "People's Television Network", description: 'Official PTV live coverage', url: 'https://www.youtube.com/@ptvph/live' },
]

const categories = [
  { id: 'philippines', label: '🇵🇭 Philippines' },
  { id: 'music', label: 'Music' },
  { id: 'news', label: 'News' },
  { id: 'entertainment', label: 'Entertainment' },
  { id: 'movies', label: 'Movies' },
  { id: 'kids', label: 'Kids' },
  { id: 'public', label: 'Public TV' },
  { id: 'sports', label: 'Sports' },
  { id: 'documentary', label: 'Documentary' },
  { id: 'education', label: 'Education' },
  { id: 'religious', label: 'Religious' },
  { id: 'general', label: 'General' },
  { id: 'series', label: 'Series' },
  { id: 'asia', label: 'Asia' },
  { id: 'asean', label: 'ASEAN' },
]

export function IPTVChannels() {
  const [category, setCategory] = useState('philippines')
  const [channels, setChannels] = useState<Channel[]>([])
  const [current, setCurrent] = useState<Channel | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const videoRef = useRef<HTMLVideoElement>(null)
  const playerRef = useRef<HTMLDivElement>(null)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)

  useEffect(() => {
    let active = true
    const cached = playlistCache.get(category)
    if (cached) setChannels(cached)
    else setChannels([])
    setLoading(!cached)
    setError('')
    const controller = new AbortController()
    fetch('/api/watch-now/iptv?category=' + category, { cache: 'no-store', signal: controller.signal })
      .then(async response => {
        const data = await response.json()
        if (!response.ok) throw new Error(data.error || 'Playlist unavailable')
        if (active) {
          const next = data.channels || []
          playlistCache.set(category, next)
          setChannels(next)
        }
      })
      .catch(reason => { if (active && !cached && reason?.name !== 'AbortError') setError(reason instanceof Error ? reason.message : 'Playlist unavailable') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false; controller.abort() }
  }, [category, retry])

  useEffect(() => {
    const video = videoRef.current
    if (!video || !current) return
    let hls: any
    let cancelled = false
    const src = current.url
    setPlaying(false)
    video.controls = false
    video.muted = false
    if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = src
    } else {
      const attach = () => {
        if (cancelled || !videoRef.current) return
        if (window.Hls?.isSupported()) {
          hls = new window.Hls({ enableWorker: true, lowLatencyMode: true })
          hls.loadSource(src)
          hls.attachMedia(video)
        } else {
          video.src = src
        }
      }
      if (window.Hls) attach()
      else {
        let script = document.querySelector<HTMLScriptElement>('script[data-ysfm-hls]')
        if (!script) {
          script = document.createElement('script')
          script.src = 'https://cdn.jsdelivr.net/npm/hls.js@1.6.15/dist/hls.min.js'
          script.dataset.ysfmHls = 'true'
          document.head.appendChild(script)
        }
        script.addEventListener('load', attach, { once: true })
        script.addEventListener('error', () => setError('Hindi ma-load ang HLS video engine.'), { once: true })
      }
    }
    return () => { cancelled = true; hls?.destroy(); video.pause(); video.removeAttribute('src'); video.load() }
  }, [current])

  function togglePlayback() {
    const video = videoRef.current
    if (!video) return
    if (video.paused) void video.play().catch(() => setError('Hindi ma-play ang stream na ito.'))
    else video.pause()
  }

  function toggleMute() {
    const video = videoRef.current
    if (!video) return
    video.muted = !video.muted
    setMuted(video.muted)
  }

  function openFullscreen() {
    const node = playerRef.current
    if (node?.requestFullscreen) void node.requestFullscreen()
  }

  const visible = channels

  return <section className="mt-8 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-zinc-900 to-zinc-950 shadow-2xl shadow-black/20">
    <div className="border-b border-white/10 bg-white/[0.03] p-4 sm:p-5">
      <div className="flex items-center gap-3">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-700 text-white shadow-lg shadow-emerald-950/40"><Tv className="size-5" /></div>
        <div className="min-w-0"><h2 className="text-lg font-black tracking-tight text-white">TV CHANNELS</h2><p className="text-xs text-zinc-400">Live TV channels</p></div>
        <span className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-400/10 px-2.5 py-1.5 text-[10px] font-bold text-emerald-300"><span className="size-1.5 animate-pulse rounded-full bg-emerald-400" /> LIVE</span>
      </div>
      {category === 'philippines' && <div className="mt-4">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div><h3 className="text-sm font-bold text-white">Official PH Live Channels</h3><p className="text-[11px] text-zinc-500">Direktang link sa official YouTube LIVE pages</p></div>
          <span className="rounded-full bg-red-500/10 px-2 py-1 text-[9px] font-bold text-red-300">OFFICIAL</span>
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          {officialLiveChannels.map(channel => <a key={channel.id} href={channel.url} target="_blank" rel="noopener noreferrer" className="group flex min-w-0 items-center gap-3 rounded-xl border border-white/10 bg-black/25 p-3 transition hover:border-red-400/40 hover:bg-white/[0.05]">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-red-500/10 text-red-300"><Tv className="size-5" /></span>
            <span className="min-w-0 flex-1"><span className="block truncate text-xs font-bold text-white">{channel.name}</span><span className="mt-0.5 block truncate text-[10px] text-zinc-400">{channel.network}</span><span className="mt-1 block text-[10px] text-zinc-500">{channel.description}</span></span>
            <span className="shrink-0 rounded-full bg-red-500/10 px-2 py-1 text-[9px] font-bold text-red-300">LIVE ↗</span>
          </a>)}
        </div>
      </div>}
      <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
        {categories.map(item => <button key={item.id} onClick={() => setCategory(item.id)} className={`shrink-0 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all ${category === item.id ? 'border-emerald-400/50 bg-emerald-500 text-white shadow-md shadow-emerald-950/40' : 'border-white/10 bg-black/20 text-zinc-400 hover:border-white/25 hover:text-white'}`}>{item.label}</button>)}
      </div>
    </div>
    {current && <div className="border-b border-white/10 bg-black/30 p-3 sm:p-4">
      <div className="mb-2 flex items-center gap-2"><span className="size-2 animate-pulse rounded-full bg-red-500" /><span className="text-[10px] font-bold uppercase tracking-widest text-red-300">Now playing</span><span className="ml-auto truncate text-xs font-semibold text-zinc-300">{current.name}</span></div>
      <div ref={playerRef} className="overflow-hidden rounded-2xl border border-white/10 bg-black shadow-xl"><div className="relative aspect-video w-full"><video ref={videoRef} className="h-full w-full object-contain" playsInline autoPlay onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onVolumeChange={event => setMuted(event.currentTarget.muted)} /><div className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-gradient-to-t from-black/90 to-transparent px-3 pb-3 pt-8"><button onClick={togglePlayback} className="flex size-9 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur" aria-label={playing ? "Pause" : "Play"}>{playing ? <Pause className="size-4 fill-current" /> : <Play className="size-4 fill-current" />}</button><span className="flex-1 text-[10px] font-semibold text-white/80">LIVE</span><button onClick={toggleMute} className="flex size-9 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur" aria-label={muted ? "Unmute" : "Mute"}>{muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}</button><button onClick={openFullscreen} className="flex size-9 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur" aria-label="Fullscreen"><Maximize className="size-4" /></button></div></div></div>
      <p className="mt-2 text-[11px] text-zinc-500">{current.group} · Live stream</p>
    </div>}
    <div className="p-3 sm:p-4">
      <div className="mb-3"><h3 className="text-sm font-bold text-white">Available channels</h3><p className="text-[11px] text-zinc-500">{loading ? (channels.length ? `${visible.length} channels · updating…` : 'Loading channels…') : `${visible.length} channels`}</p></div>
      {loading && <div className="mb-3 flex justify-end"><LoaderCircle className="size-4 animate-spin text-emerald-400" /></div>}
      {error && <div className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-amber-400/20 bg-amber-400/10 p-3 text-sm text-amber-200"><span>{error}</span><button onClick={() => setRetry(value => value + 1)} className="shrink-0 rounded-lg bg-amber-300/15 px-3 py-1.5 text-xs font-bold">Retry</button></div>}
      <div className="max-h-[440px] space-y-1.5 overflow-y-auto pr-1">
        {loading && channels.length === 0 && <div className="rounded-xl bg-white/[0.03] p-4 text-center text-xs text-zinc-500">Fetching playlist…</div>}
        {visible.slice(0, 120).map((channel, index) => <button key={channel.id} onClick={() => setCurrent(channel)} className={`group flex w-full min-w-0 items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-all ${current?.id === channel.id ? 'border-emerald-400/40 bg-emerald-500/10 shadow-inner shadow-emerald-950/30' : 'border-transparent bg-white/[0.025] hover:border-white/10 hover:bg-white/[0.06]'}`}>
          <span className="w-5 shrink-0 text-center text-[10px] tabular-nums text-zinc-600">{String(index + 1).padStart(2,'0')}</span>
          {channel.logo ? <img src={channel.logo} alt="" className="size-10 shrink-0 rounded-lg border border-white/10 bg-black object-contain p-0.5" loading="lazy" /> : <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-black"><Tv className="size-4 text-zinc-500" /></span>}
          <span className="min-w-0 flex-1"><span className={`block truncate text-xs font-bold ${current?.id === channel.id ? 'text-emerald-300' : 'text-zinc-200'}`}>{channel.name}</span><span className="mt-0.5 block truncate text-[10px] text-zinc-500">{channel.group || 'Live channel'}</span></span>
          {current?.id === channel.id ? <span className="shrink-0 rounded-full bg-emerald-400/15 px-2 py-1 text-[9px] font-bold text-emerald-300">PLAYING</span> : <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-zinc-400 transition group-hover:bg-emerald-500 group-hover:text-white"><Play className="size-3.5 fill-current" /></span>}
        </button>)}
      </div>
      {!loading && !error && visible.length === 0 && <div className="rounded-2xl border border-dashed border-white/10 px-4 py-9 text-center"><Tv className="mx-auto mb-2 size-7 text-zinc-600" /><p className="text-sm font-semibold text-zinc-300">Walang available na channel sa category na ito</p><p className="mt-1 text-xs text-zinc-500">Pumili ng ibang category.</p></div>}
      <p className="mt-3 border-t border-white/5 pt-3 text-[10px] leading-relaxed text-zinc-600">Public playlist sources: iptv-org and community IPTV lists. HTTPS streams only; DRM-protected streams are excluded. Channel availability and rights vary by broadcaster, region, and source uptime.</p>
    </div>
  </section>
}
