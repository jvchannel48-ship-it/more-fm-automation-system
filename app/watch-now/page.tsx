'use client'

import { useRef, useState } from 'react'
import { Search, Play, ListVideo, Tv, ChevronRight } from 'lucide-react'
import { IPTVChannels } from '@/components/watch-now/iptv-channels'

type Video = { id: string; title: string; channel: string; thumbnail: string; publishedAt: string }
const discoveries = [
  { label: 'Trending Music', query: 'trending music official music video' },
  { label: 'OPM Love Songs', query: 'OPM love songs official music video' },
  { label: 'English Love Songs', query: 'English love songs official music video' },
  { label: 'Classic Hits', query: 'classic hits 70s 80s 90s official music video' },
  { label: 'Full Episodes', query: 'full episodes Filipino TV official' },
]
const playlists = [
  { name: 'OPM Love Songs', query: 'OPM love songs official music video' },
  { name: 'English Love Songs', query: 'English romantic songs official music video' },
  { name: 'Classic 70s–90s', query: '70s 80s 90s classic hits official video' },
  { name: 'TV Full Episodes', query: 'full episodes official Filipino series' },
]

export default function WatchNowPage() {
  const [query, setQuery] = useState('')
  const [items, setItems] = useState<Video[]>([])
  const [current, setCurrent] = useState<Video | null>(null)
  const [queue, setQueue] = useState<Video[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [searchUnavailable, setSearchUnavailable] = useState(false)
  const [showQueue, setShowQueue] = useState(false)
  const [rotated, setRotated] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [compact, setCompact] = useState(false)
  const playerBoxRef = useRef<HTMLElement>(null)

  async function search(term: string) {
    const clean = term.trim()
    if (!clean) return
    setQuery(clean)
    setBusy(true)
    setError('')
    setSearchUnavailable(false)
    try {
      const response = await fetch('/api/watch-now/search?q=' + encodeURIComponent(clean), { cache: 'no-store' })
      const data = await response.json()
      if (data.unavailable) { setItems([]); setSearchUnavailable(true); setError(''); return }
      if (!response.ok) { const message = String(data.error || 'Search failed.'); if (/api key|YOUTUBE_API_KEY|not configured/i.test(message)) { setItems([]); setSearchUnavailable(true); return } throw new Error(message) }
      setSearchUnavailable(false)
      setItems(data.items || [])
      if (!data.items?.length) setError('Walang nahanap na video. Subukan ang ibang search.')
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Search failed.'\n      setError(/api key|YOUTUBE_API_KEY|not configured/i.test(message) ? 'Hindi available ang integrated video search sa ngayon.' : message)
    } finally {
      setBusy(false)
    }
  }

  function play(video: Video) {
    setCurrent(video)
    setQueue(old => old.some(item => item.id === video.id) ? old : [...old, video])
  }
  function next() {
    if (!current) return
    const index = queue.findIndex(item => item.id === current.id)
    if (queue[index + 1]) setCurrent(queue[index + 1])
  }

  return <main className="mx-auto min-h-screen max-w-5xl px-3 pb-40 pt-5 text-white sm:px-5">
    <div className="mb-5 flex items-center gap-3">
      <div className="flex size-11 items-center justify-center rounded-2xl bg-red-600"><Tv className="size-6" /></div>
      <div><h1 className="text-2xl font-black">Watch Now</h1><p className="text-xs text-zinc-400">Watch Free • Movies, music & live TV</p></div>
    </div>

    <form className="mb-4 flex gap-2" onSubmit={event => { event.preventDefault(); search(query) }}>
      <div className="flex min-w-0 flex-1 items-center gap-2 rounded-full border border-white/15 bg-zinc-900 px-4">
        <Search className="size-5 shrink-0 text-zinc-400" />
        <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search videos, songs, artists, episodes..." className="h-12 min-w-0 flex-1 bg-transparent text-sm outline-none" />
      </div>
      <button className="rounded-full bg-red-600 px-5 text-sm font-bold" disabled={busy}>{busy ? '...' : 'Search'}</button>
    </form>

    <div className="mb-5 flex gap-2 overflow-x-auto pb-2">
      {discoveries.map(item => <button key={item.label} onClick={() => search(item.query)} className="shrink-0 rounded-full border border-white/15 bg-zinc-900 px-4 py-2 text-xs font-semibold">{item.label}</button>)}
    </div>

    {current && <section ref={playerBoxRef} className={`mb-6 overflow-hidden rounded-2xl border border-white/10 bg-zinc-900 transition-all ${compact ? 'mx-auto max-w-sm' : 'w-full'}`}>
      <div className={`relative mx-auto overflow-hidden bg-black ${rotated ? "aspect-[9/16] max-h-[75dvh] max-w-sm" : "aspect-video w-full"}`}>
        <iframe key={current.id} className="absolute origin-center transition-transform duration-200" style={{ width: rotated ? "177.78%" : "100%", height: rotated ? "56.25%" : "100%", top: "50%", left: "50%", transform: `translate(-50%, -50%) rotate(${rotated ? 90 : 0}deg) scale(${zoom})` }} src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(current.id)}?autoplay=1&controls=1&playsinline=1&rel=0&enablejsapi=1&vq=hd1080`} title={current.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen />
      </div>
      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 px-3 py-2">
        <button onClick={() => setRotated(value => !value)} className="rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold">↻ Rotate</button>
        <button onClick={() => setZoom(value => Math.max(1, +(value - 0.25).toFixed(2)))} className="rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold">− Zoom</button>
        <span className="min-w-8 text-center text-[10px] text-zinc-400">{Math.round(zoom * 100)}%</span>
        <button onClick={() => setZoom(value => Math.min(2, +(value + 0.25).toFixed(2)))} className="rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold">+ Zoom</button>
        <button onClick={() => { const node = playerBoxRef.current; if (node?.requestFullscreen) void node.requestFullscreen() }} className="rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold">⛶ Full screen</button>
        <button onClick={() => setCompact(value => !value)} className="ml-auto rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold">{compact ? '↗ Expand' : '▣ Mini box'}</button>
      </div>
      <div className="flex items-center gap-3 p-3">
        <div className="min-w-0 flex-1"><p className="line-clamp-2 text-sm font-bold">{current.title}</p><p className="text-xs text-zinc-400">{current.channel}</p></div>
        <button onClick={next} className="flex shrink-0 items-center gap-1 rounded-full bg-white/10 px-3 py-2 text-xs"><ChevronRight className="size-4" /> Next</button>
        <button onClick={() => setShowQueue(value => !value)} className="rounded-full bg-white/10 p-2" aria-label="Playlist"><ListVideo className="size-5" /></button>
      </div>
      {showQueue && <div className="border-t border-white/10 p-3"><p className="mb-2 text-xs font-bold uppercase tracking-wider text-zinc-400">Playlist / Episodes</p>{queue.map((item, index) => <button key={item.id} onClick={() => setCurrent(item)} className="flex w-full items-center gap-3 rounded-lg p-2 text-left hover:bg-white/5"><span className="text-xs text-zinc-500">{index + 1}</span><span className="line-clamp-1 flex-1 text-xs">{item.title}</span>{current.id === item.id && <Play className="size-3 text-red-400" />}</button>)}</div>}
    </section>}

    <section className="mb-6">
      <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-extrabold">Discover</h2>{(items.length > 0 || query.trim()) && <span className="text-xs text-zinc-500">{items.length} videos</span>}</div>
      {error && <p className="mb-3 rounded-xl border border-amber-400/20 bg-amber-400/10 p-3 text-sm text-amber-200">{error}</p>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {items.map(video => <button key={video.id} onClick={() => play(video)} className="overflow-hidden rounded-xl bg-zinc-900 text-left">
          <div className="relative aspect-video bg-black"><img src={video.thumbnail} alt="" className="h-full w-full object-cover" /><span className="absolute bottom-2 right-2 rounded bg-black/80 p-2"><Play className="size-4 fill-white" /></span></div>
          <div className="p-3"><p className="line-clamp-2 text-sm font-bold">{video.title}</p><p className="mt-1 text-xs text-zinc-400">{video.channel}</p></div>
        </button>)}
      </div>
      {!items.length && !busy && !error && searchUnavailable && query.trim() && <a className="inline-flex rounded-full bg-red-600 px-4 py-2 text-xs font-bold text-white" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`} target="_blank" rel="noopener noreferrer">Search on YouTube ↗</a>}\n      {!items.length && !busy && !error && !searchUnavailable && <p className="text-sm text-zinc-500">Pumili ng Discover category o mag-search sa itaas.</p>}
    </section>

    <IPTVChannels />

    <section><h2 className="mb-3 text-lg font-extrabold">Playlists & Episodes</h2><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{playlists.map(item => <button key={item.name} onClick={() => search(item.query)} className="rounded-xl border border-white/10 bg-zinc-900 p-3 text-left text-xs font-semibold">{item.name}<span className="mt-2 block text-zinc-500">Open playlist search →</span></button>)}</div></section>
  </main>
}
