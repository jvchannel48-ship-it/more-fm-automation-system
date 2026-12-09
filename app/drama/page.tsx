'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Clapperboard, Search, Play, RotateCw, Film, Heart, Flame, Smile,
  Tv, Sparkles, X, Loader2, ChevronLeft, ListVideo, Clock3
} from 'lucide-react'

type DailymotionVideo = {
  id: string
  title: string
  thumbnail_360_url?: string
  duration?: number
}

type DailymotionResponse = { list?: DailymotionVideo[] }

const API = 'https://api.dailymotion.com/videos?fields=id,title,thumbnail_360_url,duration&limit=12&sort=recent&search='

const categories = [
  { name: 'Short Drama', query: 'short drama', icon: Clapperboard, color: 'from-fuchsia-700 to-rose-950', mark: 'SD' },
  { name: 'HD Movies', query: 'HD full movie', icon: Film, color: 'from-sky-700 to-blue-950', mark: 'HD' },
  { name: 'Love & Romance', query: 'romance short film', icon: Heart, color: 'from-pink-700 to-red-950', mark: 'LOVE' },
  { name: 'Action & Adventure', query: 'action movie', icon: Flame, color: 'from-orange-700 to-amber-950', mark: 'ACTION' },
  { name: 'Comedy & Lifestyle', query: 'comedy short film', icon: Smile, color: 'from-yellow-700 to-orange-950', mark: 'FUN' },
  { name: 'K-Drama & C-Drama', query: 'K drama mini series', icon: Tv, color: 'from-violet-700 to-indigo-950', mark: 'K/C' },
  { name: 'Filipino Stories', query: 'Tagalog Filipino drama', icon: Sparkles, color: 'from-emerald-700 to-teal-950', mark: 'PH' },
]

const featured = [
  { title: 'Romance Mini Series', subtitle: 'Love • Drama • Episodes', query: 'romance mini series' },
  { title: 'Billionaire & CEO Stories', subtitle: 'Short Drama • Series', query: 'billionaire CEO drama' },
  { title: 'Mystery & Revenge', subtitle: 'Thriller • Suspense', query: 'mystery revenge drama' },
  { title: 'Pinoy Short Films', subtitle: 'Filipino • Drama', query: 'Pinoy Tagalog short film' },
]

function formatDuration(seconds?: number) {
  if (!seconds || !Number.isFinite(seconds)) return ''
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return mins > 0 ? `${mins}:${String(secs).padStart(2, '0')}` : `${secs}s`
}

export default function DramaPage() {
  const [query, setQuery] = useState('short drama')
  const [videos, setVideos] = useState<DailymotionVideo[]>([])
  const [episodes, setEpisodes] = useState<DailymotionVideo[]>([])
  const [selectedVideo, setSelectedVideo] = useState<DailymotionVideo | null>(null)
  const [loading, setLoading] = useState(false)
  const [episodesLoading, setEpisodesLoading] = useState(false)
  const [error, setError] = useState('')
  const [episodeError, setEpisodeError] = useState('')
  const [playing, setPlaying] = useState(false)
  const [theaterMode, setTheaterMode] = useState(false)
  const [activeCategory, setActiveCategory] = useState('Short Drama')
  const playerShellRef = useRef<HTMLDivElement>(null)

  const playerUrl = useMemo(() => selectedVideo
    ? `https://geo.dailymotion.com/player.html?video=${encodeURIComponent(selectedVideo.id)}&autoplay=1`
    : '', [selectedVideo])

  // Debounced live search. Results update inside the lobby without opening another site.
  useEffect(() => {
    const term = query.trim()
    if (!term) {
      setVideos([])
      setError('')
      setLoading(false)
      return
    }

    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      setLoading(true)
      setError('')
      try {
        const response = await fetch(API + encodeURIComponent(term), {
          signal: controller.signal,
          headers: { Accept: 'application/json' },
        })
        if (!response.ok) throw new Error(`Dailymotion search failed (${response.status}).`)
        const data = await response.json() as DailymotionResponse
        setVideos(Array.isArray(data.list) ? data.list.filter(item => item?.id && item?.title) : [])
      } catch (err) {
        if (!controller.signal.aborted) {
          setVideos([])
          setError(err instanceof Error ? err.message : 'Unable to load videos. Please try again.')
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }, 350)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [query])

  // Fetch related videos as an episode queue when a title is selected.
  useEffect(() => {
    if (!selectedVideo) {
      setEpisodes([])
      setEpisodeError('')
      return
    }

    const controller = new AbortController()
    const relatedQuery = `${selectedVideo.title} episode`
    setEpisodesLoading(true)
    setEpisodeError('')

    fetch(API + encodeURIComponent(relatedQuery), {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    })
      .then(response => {
        if (!response.ok) throw new Error('Could not load related episodes.')
        return response.json() as Promise<DailymotionResponse>
      })
      .then(data => {
        const related = Array.isArray(data.list) ? data.list.filter(item => item?.id && item.id !== selectedVideo.id) : []
        setEpisodes(related)
      })
      .catch(err => {
        if (!controller.signal.aborted) {
          setEpisodes([])
          setEpisodeError(err instanceof Error ? err.message : 'Related episodes are unavailable.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setEpisodesLoading(false)
      })

    return () => controller.abort()
  }, [selectedVideo])

  function chooseVideo(video: DailymotionVideo) {
    setSelectedVideo(video)
    setPlaying(false)
    setTheaterMode(false)
  }

  async function toggleTheater() {
    const next = !theaterMode
    setTheaterMode(next)
    if (next) {
      try {
        await playerShellRef.current?.requestFullscreen?.()
        const orientation = screen.orientation as ScreenOrientation & { lock?: (orientation: string) => Promise<void> }
        await orientation.lock?.('landscape')
      } catch {
        // Fullscreen/orientation locking is not supported by every mobile browser.
        // The fixed theater layout remains available as a fallback.
      }
    } else {
      try {
        const orientation = screen.orientation as ScreenOrientation & { unlock?: () => void }
        orientation.unlock?.()
        if (document.fullscreenElement) await document.exitFullscreen()
      } catch {
        // Browser may already have exited fullscreen.
      }
    }
  }

  useEffect(() => {
    if (selectedVideo && !theaterMode) {
      document.getElementById('drama-player')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [selectedVideo, theaterMode])

  useEffect(() => {
    const onFullscreenChange = () => {
      if (!document.fullscreenElement) setTheaterMode(false)
    }
    document.addEventListener('fullscreenchange', onFullscreenChange)
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange)
  }, [])

  return (
    <main className="mx-auto min-h-screen max-w-6xl space-y-6 px-4 pb-36 pt-5 text-white">
      <header className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.28em] text-fuchsia-300">YS FM Entertainment</p>
          <h1 className="mt-1 text-3xl font-black tracking-tight">Short Drama</h1>
          <p className="mt-1 text-sm text-zinc-400">Discover movies, mini-series and episodes</p>
        </div>
        <div className="flex size-14 items-center justify-center rounded-2xl border border-fuchsia-300/30 bg-gradient-to-br from-fuchsia-500/30 to-indigo-500/20">
          <Clapperboard className="size-7 text-fuchsia-200" />
        </div>
      </header>

      <form onSubmit={event => event.preventDefault()} className="sticky top-2 z-20 flex gap-2 rounded-2xl border border-white/10 bg-zinc-900/95 p-2 shadow-xl backdrop-blur">
        <Search className="ml-2 mt-2.5 size-5 shrink-0 text-zinc-400" />
        <input
          value={query}
          onChange={event => setQuery(event.target.value)}
          placeholder="Search Pinoy drama, short film, Tagalog movie, actor..."
          aria-label="Search movies and dramas"
          className="min-w-0 flex-1 bg-transparent px-1 py-2 text-sm outline-none"
        />
        {query && <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className="rounded-lg px-2 text-zinc-400"><X className="size-4" /></button>}
        {loading && <Loader2 className="mr-2 mt-2 size-5 animate-spin text-fuchsia-300" />}
      </form>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">{query.trim() ? 'Live Search Results' : 'Discover Movies'}</h2>
          <span className="text-xs text-zinc-500">Dailymotion · Live</span>
        </div>
        {error && <p role="alert" className="rounded-xl border border-red-400/20 bg-red-950/30 p-3 text-sm text-red-200">{error}</p>}
        {!error && videos.length === 0 && !loading && query.trim() && <p className="rounded-xl border border-white/10 bg-zinc-900/70 p-4 text-sm text-zinc-400">Walang nahanap na video. Subukan ang ibang title o keyword.</p>}
        {loading && videos.length === 0 && <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{[1,2,3,4].map(item => <div key={item} className="aspect-[3/4] animate-pulse rounded-2xl bg-zinc-800" />)}</div>}
        {videos.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {videos.map(video => (
              <button key={video.id} onClick={() => chooseVideo(video)} className="group overflow-hidden rounded-2xl border border-white/10 bg-zinc-900 text-left transition hover:border-fuchsia-400/50 active:scale-[.98]">
                <div className="relative aspect-[3/4] overflow-hidden bg-gradient-to-br from-fuchsia-900 to-slate-950">
                  {video.thumbnail_360_url && <img src={video.thumbnail_360_url} alt="" loading="lazy" className="size-full object-cover transition duration-300 group-hover:scale-105" />}
                  <span className="absolute left-2 top-2 rounded-md bg-black/75 px-2 py-1 text-[9px] font-black tracking-wider text-cyan-200">HD</span>
                  {video.duration ? <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-1 text-[10px]">{formatDuration(video.duration)}</span> : null}
                  <span className="absolute inset-0 flex items-center justify-center bg-black/0 transition group-hover:bg-black/25"><span className="flex size-11 items-center justify-center rounded-full bg-fuchsia-500/90 opacity-0 shadow-lg transition group-hover:opacity-100"><Play className="ml-0.5 size-5 fill-current" /></span></span>
                </div>
                <div className="p-3"><p className="line-clamp-2 min-h-10 text-xs font-bold leading-5">{video.title}</p><p className="mt-1 text-[10px] text-zinc-500">Dailymotion</p></div>
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between"><h2 className="text-lg font-bold">Explore Categories</h2><span className="text-xs text-zinc-500">Tap to search</span></div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {categories.map(category => {
            const Icon = category.icon
            return <button key={category.name} onClick={() => { setActiveCategory(category.name); setQuery(category.query) }} className={`relative flex min-h-28 flex-col justify-between overflow-hidden rounded-2xl border p-3 text-left transition active:scale-[.98] ${activeCategory === category.name ? 'border-fuchsia-300/70 ring-1 ring-fuchsia-300/30' : 'border-white/10'} bg-gradient-to-br ${category.color}`}>
              <span className="flex size-10 items-center justify-center rounded-xl bg-black/25"><Icon className="size-6" /></span>
              <span className="text-sm font-extrabold">{category.name}</span>
              <span className="absolute right-2 top-2 text-[9px] font-black tracking-widest text-white/35">{category.mark}</span>
            </button>
          })}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">Featured Collections</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {featured.map((item, index) => (
            <button key={item.title} onClick={() => { setActiveCategory(item.title); setQuery(item.query) }} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-zinc-900/80 p-3 text-left">
              <span className={`flex size-16 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${['from-rose-600 to-violet-950','from-amber-500 to-red-950','from-slate-500 to-indigo-950','from-emerald-600 to-blue-950'][index]}`}><Film className="size-7" /></span>
              <span className="min-w-0 flex-1"><b className="block text-sm">{item.title}</b><small className="text-zinc-400">{item.subtitle}</small></span>
              <Search className="size-5 text-fuchsia-300" />
            </button>
          ))}
        </div>
      </section>

      {selectedVideo && (
        <section className={theaterMode ? 'fixed inset-0 z-[70] flex items-center justify-center bg-black p-2' : 'space-y-3'}>
          <div className={theaterMode ? 'w-full max-w-6xl' : 'space-y-3'}>
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-widest text-fuchsia-300">Now Playing</p>
                <h2 className="truncate font-bold">{selectedVideo.title}</h2>
              </div>
              <button onClick={() => { setSelectedVideo(null); setPlaying(false); setTheaterMode(false) }} aria-label="Close player" className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-zinc-900 text-zinc-300"><X className="size-5" /></button>
            </div>
            <div id="drama-player" ref={playerShellRef} className={`relative w-full overflow-hidden rounded-2xl bg-black ${theaterMode ? 'mx-auto max-h-[90vh] max-w-6xl' : ''}`}>
              <div className="aspect-video w-full">
                {playing ? (
                  <iframe key={selectedVideo.id} title={selectedVideo.title} src={playerUrl} className="size-full border-0" allow="autoplay; fullscreen; picture-in-picture" allowFullScreen />
                ) : (
                  <button onClick={() => setPlaying(true)} className="relative flex size-full items-center justify-center bg-gradient-to-br from-zinc-900 to-black text-white">
                    {selectedVideo.thumbnail_360_url && <img src={selectedVideo.thumbnail_360_url} alt="" className="absolute inset-0 size-full object-cover opacity-45" />}
                    <span className="absolute inset-0 bg-black/30" />
                    <span className="relative flex size-16 items-center justify-center rounded-full bg-fuchsia-500 shadow-2xl shadow-fuchsia-500/30"><Play className="ml-1 size-7 fill-current" /></span>
                    <span className="absolute bottom-4 left-4 right-4 line-clamp-1 text-left text-sm font-bold">{selectedVideo.title}</span>
                  </button>
                )}
              </div>
              <button onClick={toggleTheater} aria-label={theaterMode ? 'Exit theater mode' : 'Rotate player to theater mode'} title="Rotate / Theater mode" className="absolute right-2 top-1/2 z-10 flex size-10 -translate-y-1/2 items-center justify-center rounded-xl border border-white/30 bg-black/75 text-white shadow-lg backdrop-blur"><RotateCw className="size-5" /></button>
            </div>
            {theaterMode && <p className="mt-3 text-center text-xs text-zinc-400">Tap the rotate button again to exit theater mode.</p>}
          </div>
        </section>
      )}

      {selectedVideo && !theaterMode && (
        <section className="space-y-3 rounded-2xl border border-white/10 bg-zinc-900/70 p-4">
          <div className="flex items-center gap-2"><ListVideo className="size-5 text-fuchsia-300" /><h3 className="font-bold">Episodes & Related Videos</h3></div>
          {episodesLoading && <p className="flex items-center gap-2 text-sm text-zinc-400"><Loader2 className="size-4 animate-spin" /> Loading related episodes...</p>}
          {episodeError && <p className="text-xs text-amber-200">{episodeError}</p>}
          {!episodesLoading && episodes.length === 0 && !episodeError && <p className="text-xs text-zinc-400">Wala pang related episodes na nakita para sa title na ito.</p>}
          <div className="space-y-2">
            {episodes.map((episode, index) => (
              <button key={episode.id} onClick={() => chooseVideo(episode)} className="flex w-full items-center gap-3 rounded-xl border border-white/5 bg-black/30 p-2 text-left hover:border-fuchsia-400/40">
                <span className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-zinc-800">
                  {episode.thumbnail_360_url && <img src={episode.thumbnail_360_url} alt="" loading="lazy" className="size-full object-cover" />}
                  <span className="absolute inset-0 flex items-center justify-center bg-black/20"><Play className="size-5 fill-white" /></span>
                </span>
                <span className="min-w-0 flex-1"><span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-fuchsia-300">Episode / Related {index + 1}</span><span className="line-clamp-2 block text-xs font-semibold">{episode.title}</span>{episode.duration ? <span className="mt-1 flex items-center gap-1 text-[10px] text-zinc-500"><Clock3 className="size-3" />{formatDuration(episode.duration)}</span> : null}</span>
                <Play className="size-4 shrink-0 text-fuchsia-300" />
              </button>
            ))}
          </div>
        </section>
      )}

      <p className="text-[11px] leading-relaxed text-zinc-500">Search and playback are provided by Dailymotion. The HD label identifies the movie-card style only; actual video quality depends on the source upload. Some videos may be private, restricted, or unavailable for embedding.</p>
    </main>
  )
}
