'use client'

import { useMemo, useState } from 'react'
import { Clapperboard, Search, Play, RotateCw, Film, X, Youtube } from 'lucide-react'

const featured = [
  { title: 'Romance Mini Series', subtitle: 'Love • Drama • Episodes', query: 'romance short drama shorts' },
  { title: 'Billionaire & CEO Stories', subtitle: 'Short Drama • Series', query: 'billionaire CEO short drama shorts' },
  { title: 'Mystery & Revenge', subtitle: 'Thriller • Suspense', query: 'mystery revenge short drama shorts' },
  { title: 'Pinoy Short Films', subtitle: 'Filipino • Drama', query: 'Pinoy Tagalog short film shorts' },
]

function getYouTubeId(value: string) {
  const input = value.trim()
  const patterns = [
    /youtube\.com\/shorts\/([\w-]{11})/,
    /youtube\.com\/embed\/([\w-]{11})/,
    /youtube\.com\/watch\?v=([\w-]{11})/,
    /youtu\.be\/([\w-]{11})/,
  ]
  for (const pattern of patterns) {
    const match = input.match(pattern)
    if (match?.[1]) return match[1]
  }
  return /^[\w-]{11}$/.test(input) ? input : null
}

export default function DramaPage() {
  const [query, setQuery] = useState('short drama shorts')
  const [videoUrl, setVideoUrl] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [theaterMode, setTheaterMode] = useState(false)
  const playerUrl = useMemo(() => selectedId ? 'https://www.youtube.com/embed/' + selectedId + '?autoplay=1&playsinline=1' : '', [selectedId])

  function searchYouTube(term = query) {
    if (term.trim()) window.open('https://www.youtube.com/results?search_query=' + encodeURIComponent(term.trim()), '_blank', 'noopener,noreferrer')
  }

  function playVideo() {
    const id = getYouTubeId(videoUrl)
    if (!id) {
      window.alert('I-paste ang valid YouTube Shorts o video link.')
      return
    }
    setSelectedId(id)
    setTheaterMode(false)
    document.getElementById('drama-player')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  async function toggleTheater() {
    const next = !theaterMode
    setTheaterMode(next)
    if (next) {
      try {
        await document.getElementById('drama-player')?.requestFullscreen?.()
        const orientation = screen.orientation as ScreenOrientation & { lock?: (orientation: string) => Promise<void> }
        await orientation.lock?.('landscape')
      } catch { /* Browser-dependent fullscreen/orientation support. */ }
    } else {
      try {
        const orientation = screen.orientation as ScreenOrientation & { unlock?: () => void }
        orientation.unlock?.()
        if (document.fullscreenElement) await document.exitFullscreen()
      } catch { /* Ignore browser fullscreen errors. */ }
    }
  }

  return (
    <main className="mx-auto min-h-screen max-w-6xl space-y-6 px-4 pb-36 pt-5 text-white">
      <header className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.28em] text-red-300">YS FM Entertainment</p>
          <h1 className="mt-1 text-3xl font-black tracking-tight">YouTube Shorts</h1>
          <p className="mt-1 text-sm text-zinc-400">Search and watch short videos in the app</p>
        </div>
        <div className="flex size-14 items-center justify-center rounded-2xl border border-red-300/30 bg-red-500/15"><Youtube className="size-7 text-red-300" /></div>
      </header>

      <section className="space-y-3 rounded-2xl border border-white/10 bg-zinc-900/80 p-4">
        <h2 className="font-bold">Search YouTube Shorts</h2>
        <form onSubmit={event => { event.preventDefault(); searchYouTube() }} className="flex gap-2">
          <Search className="mt-3 size-5 shrink-0 text-zinc-400" />
          <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search short drama, Pinoy, romance..." aria-label="Search YouTube Shorts" className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none" />
          <button type="submit" className="rounded-xl bg-red-600 px-3 py-2 text-sm font-bold">Search</button>
        </form>
        <p className="text-xs text-zinc-500">Magbubukas ang YouTube search. Pumili ng Shorts video at kopyahin ang link nito para i-play dito.</p>
      </section>

      <section className="space-y-3 rounded-2xl border border-white/10 bg-zinc-900/80 p-4">
        <h2 className="font-bold">Play a Shorts link</h2>
        <input value={videoUrl} onChange={event => setVideoUrl(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') playVideo() }} placeholder="Paste YouTube Shorts link dito..." aria-label="YouTube Shorts link" className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-3 text-sm outline-none focus:border-red-400" />
        <button onClick={playVideo} className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 font-bold"><Play className="size-4 fill-current" /> Play in App</button>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">Featured Searches</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {featured.map((item, index) => (
            <button key={item.title} onClick={() => { setQuery(item.query); searchYouTube(item.query) }} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-zinc-900/80 p-3 text-left">
              <span className={'flex size-16 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ' + ['from-rose-600 to-violet-950','from-amber-500 to-red-950','from-slate-500 to-indigo-950','from-emerald-600 to-blue-950'][index]}><Film className="size-7" /></span>
              <span className="min-w-0 flex-1"><b className="block text-sm">{item.title}</b><small className="text-zinc-400">{item.subtitle}</small></span>
              <Search className="size-5 text-red-300" />
            </button>
          ))}
        </div>
      </section>

      {selectedId && (
        <section className={theaterMode ? 'fixed inset-0 z-[70] flex items-center justify-center bg-black p-2' : 'space-y-3'}>
          <div className={theaterMode ? 'w-full max-w-6xl' : 'space-y-3'}>
            <div className="flex items-center justify-between gap-3">
              <div><p className="text-xs font-bold uppercase tracking-widest text-red-300">Now Playing</p><h2 className="truncate font-bold">YouTube Short Video</h2></div>
              <button onClick={() => { setSelectedId(null); setTheaterMode(false) }} aria-label="Close player" className="flex size-10 items-center justify-center rounded-xl border border-white/10 bg-zinc-900 text-zinc-300"><X className="size-5" /></button>
            </div>
            <div id="drama-player" className="relative w-full overflow-hidden rounded-2xl bg-black">
              <div className="mx-auto aspect-[9/16] max-h-[78vh] w-full max-w-[440px]">
                <iframe key={selectedId} title="YouTube Shorts player" src={playerUrl} className="size-full border-0" referrerPolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
              </div>
              <button onClick={toggleTheater} aria-label={theaterMode ? 'Exit theater mode' : 'Rotate player to theater mode'} title="Rotate / Theater mode" className="absolute right-2 top-1/2 z-10 flex size-10 -translate-y-1/2 items-center justify-center rounded-xl border border-white/30 bg-black/75 text-white shadow-lg"><RotateCw className="size-5" /></button>
            </div>
            <a href={'https://www.youtube.com/shorts/' + selectedId} target="_blank" rel="noreferrer" className="inline-block text-xs font-semibold text-red-300 underline underline-offset-4">Open in YouTube if playback is blocked</a>
          </div>
        </section>
      )}
    </main>
  )
}
