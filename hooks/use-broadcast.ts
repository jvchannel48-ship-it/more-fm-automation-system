'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { NowResponse, Track } from '@/lib/types'

const PRELOAD_AHEAD_MS = 25000
const DRIFT_TOLERANCE_S = 4
const EQ_FREQUENCIES = [100, 200, 400, 800, 1200, 1600, 2400, 3200]
type Slot = { el: HTMLAudioElement; uid: string | null; synced: boolean; retryAt: number; retries: number }
type AudioGraph = {
  context: AudioContext
  filters: BiquadFilterNode[]
  preamp: GainNode
  compressor: DynamicsCompressorNode
  sources: MediaElementAudioSourceNode[]
}
const clamp = (n: number) => Math.min(1, Math.max(0, n))
const curve = (n: number) => Math.sin(clamp(n) * Math.PI / 2)
function trackGain(track: Track, now: number) {
  const elapsed = (now - track.startAt) / 1000
  const remaining = track.duration - elapsed
  return Math.min(track.fadeIn > 0 ? curve(elapsed / track.fadeIn) : 1, track.fadeOut > 0 ? curve(remaining / track.fadeOut) : 1)
}
function readNumber(key: string, fallback: number) {
  try { const value = Number(localStorage.getItem(key)); return Number.isFinite(value) ? value : fallback } catch { return fallback }
}
function applySettings(graph: AudioGraph) {
  let bands = [0, 0, 0, 0, 0, 0, 0, 0]
  try {
    const parsed = JSON.parse(localStorage.getItem('ysfm-tx-eq') || '[]')
    if (Array.isArray(parsed)) bands = bands.map((v, i) => Number.isFinite(Number(parsed[i])) ? Math.max(-12, Math.min(16, Number(parsed[i]))) : v)
  } catch {}
  bands.forEach((gain, i) => { graph.filters[i].gain.setTargetAtTime(gain, graph.context.currentTime, 0.025) })
  const preamp = Math.max(0.5, Math.min(1.5, readNumber('ysfm-tx-preamp', 1)))
  graph.preamp.gain.setTargetAtTime(preamp, graph.context.currentTime, 0.025)
  graph.compressor.ratio.setTargetAtTime(Math.max(1, Math.min(8, readNumber('ysfm-tx-compression', 3))), graph.context.currentTime, 0.05)
}
export function useBroadcast(data: NowResponse | undefined, playing: boolean, volume: number) {
  const slots = useRef<Slot[]>([])
  const graph = useRef<AudioGraph | null>(null)
  const offset = useRef(0)
  const [state, setState] = useState({ onAir: false, buffering: false })
  useEffect(() => { if (data) offset.current = data.serverTime - Date.now() }, [data])

  const unlock = useCallback(() => {
    if (!slots.current.length) {
      slots.current = Array.from({ length: 3 }, () => {
        const el = new Audio()
        el.preload = 'auto'
        el.autoplay = false
        el.muted = false
        el.volume = 1
        return { el, uid: null, synced: false, retryAt: 0, retries: 0 }
      })
    }
    // AudioContext is created/resumed only from the user's Play gesture (important on mobile).
    const AudioContextClass = window.AudioContext
    if (AudioContextClass && !graph.current) {
      let context: AudioContext | null = null
      const fallbackSources: MediaElementAudioSourceNode[] = []
      try {
        context = new AudioContextClass()
        const filters = EQ_FREQUENCIES.map((hz, i) => {
          const filter = context.createBiquadFilter()
          filter.type = i === 0 ? 'lowshelf' : i === EQ_FREQUENCIES.length - 1 ? 'highshelf' : 'peaking'
          filter.frequency.value = hz
          filter.Q.value = 1
          filter.gain.value = 0
          return filter
        })
        filters.forEach((filter, i) => { if (i < filters.length - 1) filter.connect(filters[i + 1]) })
        const preamp = context.createGain()
        const compressor = context.createDynamicsCompressor()
        compressor.threshold.value = -18
        compressor.knee.value = 18
        compressor.attack.value = 0.006
        compressor.release.value = 0.18
        filters[filters.length - 1].connect(preamp)
        preamp.connect(compressor)
        compressor.connect(context.destination)
        const sources: MediaElementAudioSourceNode[] = []
        for (const slot of slots.current) {
          const source = context.createMediaElementSource(slot.el)
          fallbackSources.push(source)
          source.connect(filters[0])
          sources.push(source)
        }
        graph.current = { context, filters, preamp, compressor, sources }
        applySettings(graph.current)
      } catch {
        // If graph construction fails after a media source is created, route it straight to output.
        for (const source of fallbackSources) { try { source.disconnect(); source.connect(context!.destination) } catch {} }
        if (context?.state === 'suspended') void context.resume().catch(() => {})
        graph.current = null
      }
    }
    if (graph.current?.context.state === 'suspended') void graph.current.context.resume().catch(() => {})
  }, [])

  useEffect(() => {
    const syncEq = () => { if (graph.current) applySettings(graph.current) }
    window.addEventListener('ysfm-tx-eq-change', syncEq)
    window.addEventListener('ysfm-tx-settings-change', syncEq)
    syncEq()
    return () => {
      window.removeEventListener('ysfm-tx-eq-change', syncEq)
      window.removeEventListener('ysfm-tx-settings-change', syncEq)
    }
  }, [])

  useEffect(() => {
    const tick = () => {
      const now = Date.now() + offset.current
      const tracks = data?.tracks ?? []
      const active = tracks.filter(t => now >= t.startAt && now < t.startAt + t.duration * 1000)
      const upcoming = tracks.filter(t => t.startAt > now && t.startAt - now < PRELOAD_AHEAD_MS)
      const wanted = [...active, ...upcoming].slice(0, slots.current.length)
      const wantedIds = new Set(wanted.map(t => t.uid))
      for (const s of slots.current) if (s.uid && !wantedIds.has(s.uid)) {
        s.el.pause()
        s.el.removeAttribute('src')
        s.uid = null
        s.synced = false
      }
      let buffering = false
      for (const track of wanted) {
        let s = slots.current.find(x => x.uid === track.uid)
        if (!s) {
          s = slots.current.find(x => x.uid === null)
          if (!s) continue
          s.uid = track.uid
          s.synced = false
          s.retryAt = 0
          s.retries = 0
          s.el.src = track.src
          s.el.load()
        }
        const el = s.el
        const isActive = active.includes(track)
        if (!playing || !isActive) { if (!el.paused) el.pause(); continue }
        const expected = Math.max(0, (now - track.startAt) / 1000)
        if (el.readyState >= 1 && (!s.synced || Math.abs(el.currentTime - expected) > DRIFT_TOLERANCE_S)) {
          try { if (!el.duration || expected < el.duration - 1) el.currentTime = expected; s.synced = true } catch {}
        }
        if (el.readyState < 3 && !el.ended) buffering = true
        el.muted = false
        el.volume = clamp(trackGain(track, now) * volume)
        if (el.paused && !el.ended && now >= s.retryAt) {
          el.play().then(() => { s!.retries = 0 }).catch(() => {
            buffering = true
            s!.retries++
            s!.retryAt = now + Math.min(8000, 1000 * s!.retries)
            if (s!.retries >= 3) {
              try { el.load() } catch {}
              s!.retries = 0
              s!.retryAt = now + 2500
            }
          })
        }
      }
      const onAir = active.length > 0
      setState(prev => {
        const next = { onAir, buffering: playing && (buffering || !onAir) }
        return prev.onAir === next.onAir && prev.buffering === next.buffering ? prev : next
      })
    }
    tick()
    const id = window.setInterval(tick, 300)
    return () => window.clearInterval(id)
  }, [data, playing, volume])

  useEffect(() => {
    if (!('mediaSession' in navigator) || !playing) return
    navigator.mediaSession.metadata = new MediaMetadata({
      title: 'YS FM 107.1',
      artist: 'YS FM 107.1 · THE BEST ONLINE RADIO MUSIC STATION IN BICOL',
      album: 'YOUR HOME OF ROMANTIC MUSIC',
      artwork: [{ src: '/ys-fm-logo.svg', sizes: '180x180', type: 'image/svg+xml' }]
    })
  }, [playing])

  useEffect(() => () => {
    for (const s of slots.current) { s.el.pause(); s.el.removeAttribute('src') }
    graph.current?.context.close().catch(() => {})
    graph.current = null
    slots.current = []
  }, [])

  return { ...state, unlock }
}
