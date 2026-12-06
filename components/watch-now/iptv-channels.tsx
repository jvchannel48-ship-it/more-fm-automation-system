'use client'

import { useEffect, useRef, useState } from 'react'
import { Maximize, Minimize, Play, Radio, Tv } from 'lucide-react'

type Channel = {
  id: string
  name: string
  group: string
  logo: string
}

const incRadio: Channel = {
  id: 'inc-radio-1080p',
  name: 'INC Radio (1080p)',
  group: 'INCRadio DZEM954 · Official live stream',
  logo: '',
}

const incRadioEmbedUrl = 'https://www.youtube-nocookie.com/embed/live_stream?channel=UCbRO2CbeVVaad5PQRfh0e6A&autoplay=1&playsinline=1&vq=hd1080&rel=0'

export function IPTVChannels() {
  const [current] = useState<Channel>(incRadio)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const playerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleFullscreenChange = () => {
      const fullscreen = document.fullscreenElement === playerRef.current
      setIsFullscreen(fullscreen)
      if (!fullscreen) screen.orientation?.unlock?.()
    }

    document.addEventListener('fullscreenchange', handleFullscreenChange)
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange)
  }, [])

  async function enterLandscapeFullscreen() {
    const player = playerRef.current
    if (!player) return

    try {
      if (document.fullscreenElement !== player) await player.requestFullscreen()
      await screen.orientation?.lock?.('landscape')
    } catch {
      // Fullscreen and orientation locking are optional browser capabilities.
    }
  }

  async function toggleFullscreen() {
    if (document.fullscreenElement === playerRef.current) {
      await document.exitFullscreen().catch(() => undefined)
      screen.orientation?.unlock?.()
      return
    }
    await enterLandscapeFullscreen()
  }

  return (
    <section className="mt-8 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-zinc-900 to-zinc-950 shadow-2xl shadow-black/20">
      <div className="border-b border-white/10 bg-white/[0.03] p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-700 text-white shadow-lg shadow-emerald-950/40">
            <Tv className="size-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-black tracking-tight text-white">YS TV</h2>
            <p className="text-xs text-zinc-400">Live TV channels</p>
          </div>
          <span className="ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-400/10 px-2.5 py-1.5 text-[10px] font-bold text-emerald-300">
            <span className="size-1.5 animate-pulse rounded-full bg-emerald-400" /> LIVE
          </span>
        </div>
      </div>

      <div className="border-b border-white/10 bg-black/30 p-3 sm:p-4">
        <div className="mb-2 flex items-center gap-2">
          <span className="size-2 animate-pulse rounded-full bg-red-500" />
          <span className="text-[10px] font-bold uppercase tracking-widest text-red-300">Now playing</span>
          <span className="ml-auto truncate text-xs font-semibold text-zinc-300">{current.name}</span>
        </div>

        <div ref={playerRef} className="ys-tv-player relative aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-black shadow-xl">
          <iframe
            title={current.name}
            src={incRadioEmbedUrl}
            className="absolute inset-0 h-full w-full border-0"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />

          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between bg-gradient-to-b from-black/85 via-black/35 to-transparent px-3 pb-8 pt-3 sm:px-4 sm:pt-4">
            <span className="rounded-md border border-white/25 bg-black/65 px-2 py-1 text-[10px] font-black tracking-[0.16em] text-white shadow-lg">HD 1080p</span>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-red-300/40 bg-red-600/80 px-2 py-1 text-[10px] font-black tracking-[0.16em] text-white shadow-lg">
              <span className="size-1.5 animate-pulse rounded-full bg-white" /> LIVE
            </span>
          </div>

          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            className="absolute bottom-3 right-3 flex size-10 items-center justify-center rounded-xl border border-white/20 bg-black/65 text-white shadow-lg backdrop-blur transition hover:bg-emerald-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
            aria-label={isFullscreen ? 'Exit landscape fullscreen' : 'Open landscape fullscreen'}
            title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen landscape'}
          >
            {isFullscreen ? <Minimize className="size-4" /> : <Maximize className="size-4" />}
          </button>
        </div>

        <div className="mt-3 flex items-center justify-between gap-3">
          <p className="min-w-0 truncate text-[11px] text-zinc-500">{current.group} · 16:9 live video</p>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-red-500/10 px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-red-300">
            <Radio className="size-3" /> Live
          </span>
        </div>
      </div>

      <div className="p-3 sm:p-4">
        <div className="mb-3">
          <h3 className="text-sm font-bold text-white">Available channel</h3>
          <p className="text-[11px] text-zinc-500">Official INC Radio live video</p>
        </div>
        <button
          type="button"
          onClick={() => void enterLandscapeFullscreen()}
          className="group flex w-full min-w-0 items-center gap-3 rounded-xl border border-emerald-400/40 bg-emerald-500/10 px-3 py-3 text-left shadow-inner shadow-emerald-950/30 transition-all hover:border-emerald-300/70 hover:bg-emerald-500/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
          aria-label="Open INC Radio in landscape fullscreen"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-black">
            <Tv className="size-4 text-emerald-300" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs font-bold text-emerald-300">{current.name}</span>
            <span className="mt-0.5 block truncate text-[10px] text-zinc-500">{current.group}</span>
          </span>
          <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-400/15 px-2 py-1 text-[9px] font-bold text-emerald-300">
            <Play className="size-3 fill-current" /> PLAY
          </span>
        </button>
        <p className="mt-3 border-t border-white/5 pt-3 text-[10px] leading-relaxed text-zinc-600">Official INC Radio channel · 1080p HD target · 16:9 live player. Fullscreen opens landscape mode when the device browser supports orientation lock.</p>
      </div>
    </section>
  )
}
