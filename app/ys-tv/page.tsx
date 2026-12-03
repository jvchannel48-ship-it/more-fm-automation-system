'use client'

import { useEffect, useRef, useState } from 'react'
import { Maximize, Radio, RotateCw, Tv, LoaderCircle, CirclePlay } from 'lucide-react'

type Channel = { id: string; name: string; url: string; format: 'hls' | 'dash'; source: string }
type PlaylistResponse = { channels: Channel[]; activeId: string | null; selected: Channel | null }
type PlayerWindow = Window & { Hls?: any; dashjs?: any }

function IptvPlayer({ channel }: { channel: Channel | null }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [status, setStatus] = useState('Walang napiling IPTV channel. Pumunta sa Admin Panel at mag-test at mag-select ng playlist.')
  useEffect(() => {
    const video = videoRef.current
    if (!video || !channel) { setStatus('Walang napiling IPTV channel. Pumunta sa Admin Panel at mag-test at mag-select ng playlist.'); return }
    let engine: any
    let cancelled = false
    const loadScript = (src: string) => new Promise<void>((resolve, reject) => {
      const existing = document.querySelector<HTMLScriptElement>(`script[data-ys-tv-engine="${src}"]`)
      if (existing?.dataset.loaded === 'yes') return resolve()
      if (existing) { existing.addEventListener('load', () => resolve(), { once: true }); existing.addEventListener('error', () => reject(new Error('Hindi ma-load ang video player.')), { once: true }); return }
      const script = document.createElement('script')
      script.src = src
      script.async = true
      script.dataset.ysTvEngine = src
      script.onload = () => { script.dataset.loaded = 'yes'; resolve() }
      script.onerror = () => reject(new Error('Hindi ma-load ang video player.'))
      document.head.appendChild(script)
    })
    const start = async () => {
      try {
        setStatus('Connecting to selected Philippine TV channel…')
        const w = window as PlayerWindow
        if (channel.format === 'hls') {
          if (video.canPlayType('application/vnd.apple.mpegurl')) {
            video.src = channel.url
            video.addEventListener('loadedmetadata', () => { if (!cancelled) setStatus('Live stream ready.') }, { once: true })
          } else {
            await loadScript('https://cdn.jsdelivr.net/npm/hls.js@1.5.18/dist/hls.min.js')
            if (cancelled) return
            if (!w.Hls?.isSupported()) throw new Error('Hindi suportado ang HLS playback sa browser na ito.')
            engine = new w.Hls({ enableWorker: true, lowLatencyMode: true })
            engine.loadSource(channel.url)
            engine.attachMedia(video)
            engine.on(w.Hls.Events.MANIFEST_PARSED, () => { if (!cancelled) setStatus('Live stream ready. Pindutin ang Play kung hindi kusang magsimula.') })
            engine.on(w.Hls.Events.ERROR, (_event: any, data: any) => { if (data?.fatal && !cancelled) setStatus('Hindi available ang stream. Maaaring offline, geo-blocked, o restricted.') })
          }
        } else {
          await loadScript('https://cdn.dashjs.org/latest/dash.all.min.js')
          if (cancelled) return
          if (!w.dashjs?.MediaPlayer) throw new Error('Hindi available ang DASH player.')
          engine = w.dashjs.MediaPlayer().create()
          engine.initialize(video, channel.url, false)
          engine.on(w.dashjs.MediaPlayer.events.STREAM_INITIALIZED, () => { if (!cancelled) setStatus('Live stream ready. Pindutin ang Play kung hindi kusang magsimula.') })
          engine.on(w.dashjs.MediaPlayer.events.ERROR, () => { if (!cancelled) setStatus('Hindi available ang stream. Maaaring offline, geo-blocked, o restricted.') })
        }
      } catch (error) { if (!cancelled) setStatus(error instanceof Error ? error.message : 'Hindi ma-play ang channel.') }
    }
    void start()
    return () => { cancelled = true; try { engine?.destroy?.() } catch {}; video.pause(); video.removeAttribute('src'); video.load() }
  }, [channel?.id])
  return <div className="space-y-2">
    <video ref={videoRef} controls playsInline autoPlay className="aspect-video w-full bg-black" />
    <p className="px-3 pb-3 text-center text-[11px] text-white/45">{status}</p>
  </div>
}

export default function YSTVPage() {
  const [data, setData] = useState<PlaylistResponse>({ channels: [], activeId: null, selected: null })
  const [loading, setLoading] = useState(true)
  const [now, setNow] = useState(new Date())
  const [error, setError] = useState('')
  useEffect(() => {
    let alive = true
    const refresh = async () => {
      try {
        const response = await fetch('/api/ys-tv/playlist', { cache: 'no-store' })
        if (!response.ok) throw new Error('Hindi ma-load ang IPTV settings.')
        const next = await response.json() as PlaylistResponse
        if (alive) { setData(next); setError('') }
      } catch (e) { if (alive) setError(e instanceof Error ? e.message : 'May error sa IPTV.') }
      finally { if (alive) setLoading(false) }
    }
    void refresh()
    const timer = setInterval(refresh, 20000)
    const clock = setInterval(() => setNow(new Date()), 15000)
    return () => { alive = false; clearInterval(timer); clearInterval(clock) }
  }, [])
  const clock = new Intl.DateTimeFormat('en-PH', { timeZone: 'Asia/Manila', hour: 'numeric', minute: '2-digit', hour12: true }).format(now)
  const goFullscreen = () => { const el = document.getElementById('ys-tv-screen'); if (el?.requestFullscreen) void el.requestFullscreen() }
  const rotateScreen = async () => {
    const el = document.getElementById('ys-tv-screen')
    try { if (el && !document.fullscreenElement) await el.requestFullscreen() } catch {}
    try { const orientation = screen.orientation; if (orientation?.type?.startsWith('landscape')) orientation.unlock(); else await orientation?.lock('landscape') } catch {}
  }
  return <main className="relative min-h-screen overflow-hidden bg-[#070711] px-3 pb-32 pt-5 text-white sm:px-6">
    <div className="pointer-events-none absolute inset-x-0 top-0 h-[560px] bg-[radial-gradient(ellipse_at_50%_0%,rgba(106,52,207,.30),transparent_68%)]" />
    <div className="relative mx-auto max-w-6xl">
      <header className="mb-5 flex items-center justify-between gap-3">
        <div><div className="flex items-center gap-2 text-[11px] font-black tracking-[.32em] text-violet-300"><Tv className="size-4" /> PHILIPPINE IPTV</div><h1 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">YS <span className="bg-gradient-to-r from-violet-400 to-fuchsia-300 bg-clip-text text-transparent">TV</span></h1><p className="mt-1 text-xs text-white/50">Live Philippine television</p></div>
        <div className="rounded-2xl border border-red-400/25 bg-red-500/10 px-3 py-2 text-right"><div className="flex items-center justify-end gap-1.5 text-[10px] font-black tracking-widest text-red-300"><span className="size-2 animate-pulse rounded-full bg-red-400" /> LIVE</div><div className="mt-1 text-lg font-bold tabular-nums">{clock}</div><div className="text-[9px] text-white/45">PHILIPPINE TIME</div></div>
      </header>
      <section id="ys-tv-screen" className="overflow-hidden rounded-2xl border border-white/10 bg-black shadow-2xl shadow-violet-950/40">
        <div className="flex items-center justify-between border-b border-white/10 bg-[#11101c] px-3 py-2 sm:px-4"><div className="flex items-center gap-2"><span className="rounded bg-red-600 px-2 py-1 text-[9px] font-black tracking-widest">LIVE</span><span className="text-xs font-bold">YS TV · IPTV</span></div><div className="flex items-center gap-3 text-[10px] text-white/45"><span>16:9</span><button onClick={rotateScreen} aria-label="Rotate TV screen" title="Rotate screen" className="rounded border border-white/10 p-1.5 hover:bg-white/10"><RotateCw className="size-4" /></button><button onClick={goFullscreen} aria-label="Fullscreen" title="Fullscreen" className="rounded p-1.5 hover:bg-white/10"><Maximize className="size-4" /></button></div></div>
        {loading ? <div className="flex aspect-video flex-col items-center justify-center gap-3 bg-[#090811] text-sm text-white/60"><LoaderCircle className="size-7 animate-spin text-violet-300" />Loading selected channel…</div> : data.selected ? <IptvPlayer key={data.selected.id} channel={data.selected} /> : <div className="flex aspect-video flex-col items-center justify-center bg-[radial-gradient(ellipse_at_center,#21133d,#050509_70%)] px-6 text-center"><Radio className="mb-4 size-12 text-violet-300" /><div className="text-2xl font-black">YS TV</div><p className="mt-2 max-w-md text-sm text-white/55">Wala pang selected IPTV channel. Buksan ang Admin Panel, mag-import ng Philippine playlist, i-test ang channel, at pindutin ang Select.</p><CirclePlay className="mt-4 size-6 text-violet-300" /></div>}
      </section>
      {error && <p className="mt-3 text-center text-xs text-red-300">{error}</p>}
    </div>
  </main>
}
