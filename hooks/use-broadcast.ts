'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { NowResponse, Track } from '@/lib/types'

const PRELOAD_AHEAD_MS = 25000
const DRIFT_TOLERANCE_S = 4
type Slot = { el: HTMLAudioElement; uid: string | null; synced: boolean; retryAt: number; retries: number; gain?: GainNode }
const clamp = (n: number) => Math.min(1, Math.max(0, n))
const curve = (n: number) => Math.sin(clamp(n) * Math.PI / 2)
function trackGain(track: Track, now: number) {
  const elapsed = (now - track.startAt) / 1000
  const remaining = track.duration - elapsed
  return Math.min(track.fadeIn > 0 ? curve(elapsed / track.fadeIn) : 1, track.fadeOut > 0 ? curve(remaining / track.fadeOut) : 1)
}
function readNumber(key: string, fallback: number) {
  try { const raw = localStorage.getItem(key); if (raw === null) return fallback; const value = Number(raw); return Number.isFinite(value) ? value : fallback } catch { return fallback }
}
export function useBroadcast(data: NowResponse | undefined, playing: boolean, volume: number) {
  const slots = useRef<Slot[]>([])
  const audioContext = useRef<AudioContext | null>(null)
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
        const slot: Slot = { el, uid: null, synced: false, retryAt: 0, retries: 0 }
        // Graphic EQ contour, with dynamics compression to reduce clipping risk.
        try {
          const ctx = audioContext.current ?? new AudioContext()
          audioContext.current = ctx
          const source = ctx.createMediaElementSource(el)
          const freqs = [60, 120, 250, 500, 1000, 2000, 4000, 8000, 12000, 16000]
          const gains = [12, 12, 12, 6, 5, 9, -12, -12, -12, -12]
          let node: AudioNode = source
          freqs.forEach((freq, i) => {
            const filter = ctx.createBiquadFilter()
            filter.type = i === 0 ? 'lowshelf' : i === freqs.length - 1 ? 'highshelf' : 'peaking'
            filter.frequency.value = freq
            filter.Q.value = 0.8
            filter.gain.value = gains[i]
            node.connect(filter)
            node = filter
          })
          const compressor = ctx.createDynamicsCompressor()
          compressor.threshold.value = -8
          compressor.knee.value = 8
          compressor.ratio.value = 12
          compressor.attack.value = 0.003
          compressor.release.value = 0.18
          node.connect(compressor)
          slot.gain = ctx.createGain()
          compressor.connect(slot.gain).connect(ctx.destination)
        } catch { slot.gain = undefined }
        return slot
      })
    }
    // Browsers create AudioContext in the suspended state until a user gesture.
    // This callback is invoked directly by the Play button, so resume the EQ graph here.
    const ctx = audioContext.current
    if (ctx && ctx.state !== 'running') void ctx.resume().catch(() => {})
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
        // Apply only player volume and fade; avoid WebAudio routing that can silence playback.
        const studioVolume = clamp(readNumber('ysfm-tx-volume', 70) / 100)
        const outputGain = clamp(trackGain(track, now) * volume * studioVolume)
        if (s.gain) { s.gain.gain.value = outputGain; el.volume = 1 } else el.volume = outputGain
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
    slots.current = []
  }, [])

  return { ...state, unlock }
}
