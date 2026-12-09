'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Film, Play, Search, RotateCw, SkipForward, X, Loader2 } from 'lucide-react'

const CATEGORIES = ['All Movies', 'Horror', 'Sci-Fi', 'Short Films', 'Comedy', 'Action']

const CATEGORY_QUERY = {
  'All Movies': 'full movie',
  Horror: 'full horror movie',
  'Sci-Fi': 'full sci fi movie',
  'Short Films': 'short film',
  Comedy: 'full comedy movie',
  Action: 'full action movie',
}

function matchesCategory(movie, category) {
  if (category === 'All Movies') return true
  const text = \`\${movie.category} \${movie.title}\`.toLowerCase()
  const terms = {
    Horror: ['horror', 'scary', 'terror'],
    'Sci-Fi': ['sci-fi', 'scifi', 'science fiction', 'sci fi'],
    'Short Films': ['short', 'shortfilm', 'short film'],
    Comedy: ['comedy', 'funny'],
    Action: ['action', 'adventure'],
  }
  return (terms[category] || []).some(term => text.includes(term))
}

export default function ShortDramaSection() {
  const [query, setQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState('All Movies')
  const [movies, setMovies] = useState([])
  const [selectedVideo, setSelectedVideo] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [rotated, setRotated] = useState(false)

  const searchMovies = useCallback(async (searchTerm) => {
    setLoading(true)
    setError('')
    try {
      const response = await fetch(\`/api/movies?q=\${encodeURIComponent(searchTerm || 'full movie')}\`, { cache: 'no-store' })
      const data = await response.json()
      if (!response.ok) throw new Error(data?.error || 'Movie search failed.')
      setMovies(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message || 'Unable to load movies.')
      setMovies([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    searchMovies('full movie')
  }, [searchMovies])

  const visibleMovies = useMemo(
    () => movies.filter(movie => matchesCategory(movie, activeCategory)),
    [movies, activeCategory]
  )

  const playMovie = (movie) => {
    setSelectedVideo(movie)
    setRotated(false)
    requestAnimationFrame(() => document.getElementById('short-drama-player')?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
  }

  const playNext = () => {
    if (!selectedVideo || movies.length < 2) return
    const currentIndex = movies.findIndex(movie => movie.id === selectedVideo.id)
    playMovie(movies[(currentIndex + 1) % movies.length])
  }

  const toggleRotate = async () => {
    const next = !rotated
    setRotated(next)
    if (next) {
      try {
        await document.getElementById('short-drama-player')?.requestFullscreen?.()
        await screen.orientation?.lock?.('landscape')
      } catch {
        // Fullscreen/orientation lock is not supported in every mobile browser.
      }
    } else {
      try {
        screen.orientation?.unlock?.()
        if (document.fullscreenElement) await document.exitFullscreen()
      } catch {
        // Ignore browser-specific fullscreen errors.
      }
    }
  }

  return (
    <section className="mx-auto min-h-screen w-full max-w-6xl space-y-5 px-4 pb-32 pt-5 text-white">
      <header className="flex items-center gap-3">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-fuchsia-500/15 text-fuchsia-300"><Film className="size-6" /></div>
        <div>
          <p className="text-xs font-bold uppercase tracking-[.22em] text-fuchsia-300">YS FM Entertainment</p>
          <h1 className="text-2xl font-black">Short Drama &amp; Movies</h1>
        </div>
      </header>

      <form onSubmit={event => { event.preventDefault(); searchMovies(query.trim() || CATEGORY_QUERY[activeCategory]) }} className="flex items-center gap-2 rounded-2xl border border-white/10 bg-zinc-900 px-3 py-2 shadow-lg">
        <Search className="size-5 shrink-0 text-zinc-400" />
        <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search movies, drama, horror..." aria-label="Search movies" className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-zinc-500" />
        <button type="submit" disabled={loading} className="rounded-xl bg-fuchsia-600 px-4 py-2 text-sm font-bold disabled:opacity-50">Search</button>
      </form>

      <nav className="flex gap-2 overflow-x-auto pb-1" aria-label="Movie categories">
        {CATEGORIES.map(category => (
          <button key={category} onClick={() => { setActiveCategory(category); searchMovies(query.trim() || CATEGORY_QUERY[category]) }} className={\`shrink-0 rounded-full border px-4 py-2 text-xs font-bold transition \${activeCategory === category ? 'border-fuchsia-400 bg-fuchsia-500 text-white' : 'border-white/10 bg-zinc-900 text-zinc-300'}\`}>
            {category}
          </button>
        ))}
      </nav>

      {selectedVideo && (
        <div className="space-y-3 rounded-2xl border border-white/10 bg-zinc-900/70 p-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-widest text-fuchsia-300">Now Playing</p><h2 className="truncate text-sm font-bold">{selectedVideo.title}</h2></div>
            <button onClick={() => { setSelectedVideo(null); setRotated(false) }} aria-label="Close player" className="rounded-lg p-2 text-zinc-400 hover:bg-white/10"><X className="size-5" /></button>
          </div>
          <div id="short-drama-player" className={\`relative mx-auto w-full overflow-hidden rounded-xl bg-black transition-all duration-300 \${rotated ? 'fixed inset-0 z-[100] flex h-screen max-h-screen items-center justify-center rounded-none' : 'aspect-video'}\`}>
            <iframe key={selectedVideo.id} title={selectedVideo.title} src={\`https://www.youtube.com/embed/\${selectedVideo.id}?autoplay=1&rel=0&modestbranding=1\`} className={rotated ? 'h-screen w-screen rotate-90 object-contain' : 'absolute inset-0 size-full'} referrerPolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
            <button onClick={toggleRotate} aria-label="Rotate video" title="Rotate Box" className="absolute right-2 top-1/2 z-[101] flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-black/75 text-white shadow-lg backdrop-blur"><RotateCw className="size-5" /></button>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-xs text-zinc-400">Playlist · {movies.length} videos</span>
            <button onClick={playNext} disabled={movies.length < 2} className="flex shrink-0 items-center gap-2 rounded-xl bg-fuchsia-600 px-3 py-2 text-xs font-bold disabled:opacity-40"><SkipForward className="size-4" /> Next Movie</button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-black">{activeCategory}</h2>
          <span className="text-xs text-zinc-500">{visibleMovies.length} movies</span>
        </div>
        {loading && <div className="flex items-center justify-center gap-2 py-10 text-sm text-zinc-400"><Loader2 className="size-5 animate-spin" /> Finding movies...</div>}
        {!loading && error && <div className="rounded-xl border border-red-400/20 bg-red-500/10 p-4 text-sm text-red-200">{error} <button onClick={() => searchMovies(query || CATEGORY_QUERY[activeCategory])} className="ml-2 underline">Try again</button></div>}
        {!loading && !error && visibleMovies.length === 0 && <div className="rounded-xl border border-white/10 bg-zinc-900 p-6 text-center text-sm text-zinc-400">No playable YouTube links found. Try another search.</div>}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {visibleMovies.map(movie => (
            <button key={movie.id} onClick={() => playMovie(movie)} className={\`group overflow-hidden rounded-2xl border text-left transition \${selectedVideo?.id === movie.id ? 'border-fuchsia-400' : 'border-white/10 bg-zinc-900 hover:border-white/30'}\`}>
              <div className="relative aspect-video bg-zinc-800">
                <img src={movie.thumbnail} alt="" loading="lazy" className="size-full object-cover transition duration-300 group-hover:scale-105" />
                <span className="absolute left-2 top-2 max-w-[85%] truncate rounded-md bg-black/75 px-2 py-1 text-[10px] font-bold text-fuchsia-200">{movie.category}</span>
                <span className="absolute bottom-2 right-2 rounded-md bg-black/75 p-1.5"><Play className="size-4 fill-white" /></span>
              </div>
              <div className="p-3"><h3 className="line-clamp-2 text-xs font-bold leading-5">{movie.title}</h3></div>
            </button>
          ))}
        </div>
      </div>

      {movies.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-black">Playlist Queue</h2>
          <div className="space-y-2">
            {movies.slice(0, 8).map((movie, index) => (
              <button key={movie.id} onClick={() => playMovie(movie)} className={\`flex w-full items-center gap-3 rounded-xl border p-2 text-left \${selectedVideo?.id === movie.id ? 'border-fuchsia-400 bg-fuchsia-500/10' : 'border-white/10 bg-zinc-900/70'}\`}>
                <img src={movie.thumbnail} alt="" loading="lazy" className="h-14 w-24 rounded-lg object-cover" />
                <span className="min-w-0 flex-1"><span className="block truncate text-xs font-bold">{movie.title}</span><span className="text-[10px] text-zinc-500">{movie.category}</span></span>
                {selectedVideo?.id === movie.id ? <span className="text-[10px] font-bold text-fuchsia-300">PLAYING</span> : <Play className="size-4 shrink-0 text-zinc-400" />}
                <span className="text-xs text-zinc-600">{index + 1}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
