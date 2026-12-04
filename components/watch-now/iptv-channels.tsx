'use client'

import { useEffect, useRef, useState } from 'react'
import { Tv, Play, Search, LoaderCircle } from 'lucide-react'

type Channel = { id: string; name: string; group: string; logo: string; url: string }
declare global {
  interface Window { Hls?: any }
}

const categories = [
  { id: 'philippines', label: '🇵🇭 Philippines' },
  { id: 'music', label: 'Music' },
  { id: 'news', label: 'News' },
  { id: 'entertainment', label: 'Entertainment' },
  { id: 'movies', label: 'Movies' },
  { id: 'kids', label: 'Kids' },
  { id: 'public', label: 'Public TV' },
]

export function IPTVChannels() {
  const [category, setCategory] = useState('philippines')
  const [channels, setChannels] = useState<Channel[]>([])
  const [current, setCurrent] = useState<Channel | null>(null)
  const [filter, setFilter] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    fetch('/api/watch-now/iptv?category=' + category, { cache: 'no-store' })
      .then(async response => {
        const data = await response.json()
        if (!response.ok) throw new Error(data.error || 'Playlist unavailable')
        if (active) setChannels(data.channels || [])
      })
      .catch(reason => { if (active) setError(reason instanceof Error ? reason.message : 'Playlist unavailable') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [category])

  useEffect(() => {
    const video = videoRef.current
    if (!video || !current) return
    let hls: any
    let cancelled = false
    const src = current.url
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

  const visible = channels.filter(channel => (channel.name + ' ' + channel.group).toLowerCase().includes(filter.toLowerCase()))

  return <section className="mt-8">
    <div className="mb-3 flex items-center gap-3">
      <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-600"><Tv className="size-5" /></div>
      <div><h2 className="text-lg font-extrabold">Live TV • Public IPTV</h2><p className="text-xs text-zinc-400">Free-to-access public channel streams</p></div>
      <span className="ml-auto rounded-full bg-emerald-500/15 px-3 py-1 text-[10px] text-emerald-300">LIVE PLAYLIST</span>
    </div>
    <div className="mb-3 flex gap-2 overflow-x-auto pb-2">
      {categories.map(item => <button key={item.id} onClick={() => setCategory(item.id)} className={`shrink-0 rounded-full border px-3 py-2 text-xs ${category === item.id ? 'border-emerald-500 bg-emerald-600 text-white' : 'border-white/15 bg-zinc-900 text-zinc-300'}`}>{item.label}</button>)}
    </div>
    {current && <div className="mb-4 overflow-hidden rounded-2xl border border-white/10 bg-zinc-900">
      <div className="aspect-video bg-black"><video ref={videoRef} className="h-full w-full" controls playsInline autoPlay /></div>
      <div className="p-3"><p className="text-sm font-bold">{current.name}</p><p className="text-xs text-zinc-400">{current.group} • Live stream</p></div>
    </div>}
    <div className="mb-3 flex items-center gap-2 rounded-xl border border-white/10 bg-zinc-900 px-3">
      <Search className="size-4 text-zinc-400" />
      <input value={filter} onChange={event => setFilter(event.target.value)} placeholder="Search channels..." className="h-10 min-w-0 flex-1 bg-transparent text-sm outline-none" />
      {loading && <LoaderCircle className="size-4 animate-spin text-zinc-400" />}
    </div>
    {error && <p className="mb-3 rounded-lg bg-amber-500/10 p-3 text-sm text-amber-200">{error}</p>}
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {visible.slice(0, 120).map(channel => <button key={channel.id} onClick={() => setCurrent(channel)} className={`flex min-w-0 items-center gap-2 rounded-xl border p-3 text-left ${current?.id === channel.id ? 'border-emerald-500 bg-emerald-500/10' : 'border-white/10 bg-zinc-900'}`}>
        {channel.logo ? <img src={channel.logo} alt="" className="size-9 shrink-0 rounded bg-black object-contain" loading="lazy" /> : <span className="flex size-9 shrink-0 items-center justify-center rounded bg-black"><Tv className="size-4 text-zinc-400" /></span>}
        <span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold">{channel.name}</span><span className="block truncate text-[10px] text-zinc-500">{channel.group}</span></span>
        <Play className="size-4 shrink-0 text-emerald-400" />
      </button>)}
    </div>
    {!loading && !error && visible.length === 0 && <p className="py-5 text-center text-sm text-zinc-500">Walang channel sa category na ito.</p>}
    <p className="mt-3 text-[10px] text-zinc-500">Philippines playlist: Harleythetech/IPHTV on GitHub. Only HTTPS streams without explicit Kodi DRM directives are listed; some streams may still be offline or geo-restricted.</p>
  </section>
}
