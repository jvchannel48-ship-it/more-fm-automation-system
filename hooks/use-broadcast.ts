'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { NowResponse, Track } from '@/lib/types'

const PRELOAD_AHEAD_MS = 90000
const DRIFT_TOLERANCE_S = 4
type Slot = { el: HTMLAudioElement; uid: string | null; synced: boolean; retryAt: number; retries: number }
type StaticWatts = 1000 | 5000 | 10000 | 50000 | 100000
type StaticNoise = { context: AudioContext; source: AudioBufferSourceNode; gain: GainNode }
const clamp = (n: number) => Math.min(1, Math.max(0, n))
const curve = (n: number) => Math.sin(clamp(n) * Math.PI / 2)
const staticGain = (watts: StaticWatts) => ({ 1000: 0.06, 5000: 0.04, 10000: 0.025, 50000: 0.008, 100000: 0 }[watts] ?? 0)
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
  const staticNoise = useRef<StaticNoise | null>(null)
  const staticConfig = useRef<{ enabled: boolean; watts: StaticWatts }>({ enabled: false, watts: 100000 })
  const completed = useRef(new Set<string>())
  const offset = useRef(0)
  const [state, setState] = useState({ onAir: false, buffering: false })
  useEffect(() => { if (data) offset.current = data.serverTime - Date.now() }, [data])

  const unlock = useCallback(() => {
    if (!slots.current.length) {
      slots.current = Array.from({ length: 3 }, () => {
        const el = new Audio()
        el.preload = 'auto'
        el.setAttribute('playsinline','')
        el.style.display = 'none'
        document.body.appendChild(el)
        el.autoplay = false
        el.muted = false
        el.volume = 1
        const slot: Slot = { el, uid: null, synced: false, retryAt: 0, retries: 0 }
        // Release the browser's media resource as soon as a downloaded track finishes.
        el.addEventListener('ended', () => {
          if (slot.uid) completed.current.add(slot.uid)
          el.pause()
          el.removeAttribute('src')
          el.load()
          slot.uid = null
          slot.synced = false
        })
        // Keep playback on the native HTMLAudioElement path for reliable stream audio.
        return slot
      })
    }
    if (!staticNoise.current) {
      const AudioContextClass = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (AudioContextClass) {
        const context = new AudioContextClass()
        const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate)
        const samples = buffer.getChannelData(0)
        for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * 0.65
        const source = context.createBufferSource()
        const filter = context.createBiquadFilter()
        const gain = context.createGain()
        source.buffer = buffer
        source.loop = true
        filter.type = 'lowpass'
        filter.frequency.value = 8500
        filter.Q.value = 0.4
        gain.gain.value = 0
        source.connect(filter).connect(gain).connect(context.destination)
        source.start()
        staticNoise.current = { context, source, gain }
      }
    }
    if (staticNoise.current?.context.state === 'suspended') void staticNoise.current.context.resume()
  }, [])

  useEffect(() => {
    const watts = data?.staticSoundWatts
    staticConfig.current = {
      enabled: data?.staticSoundEnabled === true,
      watts: watts === 1000 || watts === 5000 || watts === 10000 || watts === 50000 || watts === 100000 ? watts : 100000,
    }
    const noise = staticNoise.current
    if (!noise) return
    const target = playing && staticConfig.current.enabled ? staticGain(staticConfig.current.watts) : 0
    noise.gain.gain.cancelScheduledValues(noise.context.currentTime)
    noise.gain.gain.linearRampToValueAtTime(target, noise.context.currentTime + 0.08)
  }, [data?.staticSoundEnabled, data?.staticSoundWatts, playing])

  useEffect(() => {
    const tick = () => {
      const now = Date.now() + offset.current
      const tracks = data?.tracks ?? []
      const active = tracks.filter(t => !completed.current.has(t.uid) && now >= t.startAt && now < t.startAt + t.duration * 1000)
      const preloadAheadMs = readNumber('ysfm-buffer-ms', PRELOAD_AHEAD_MS)
      const upcoming = tracks.filter(t => !completed.current.has(t.uid) && t.startAt > now && t.startAt - now < preloadAheadMs)
      const wanted = [...active, ...upcoming].slice(0, slots.current.length)
      const wantedIds = new Set(wanted.map(t => t.uid))
      for (const s of slots.current) if (s.uid && !wantedIds.has(s.uid)) {
        s.el.pause()
        s.el.removeAttribute('src')
        s.el.load()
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
        if (!track.liveStream && el.readyState >= 1 && (!s.synced || Math.abs(el.currentTime - expected) > DRIFT_TOLERANCE_S)) {
          try { if (!el.duration || expected < el.duration - 1) el.currentTime = expected; s.synced = true } catch {}
        }
        if (el.readyState < 3 && !el.ended) buffering = true
        el.muted = false
        // Apply only player volume and fade; avoid WebAudio routing that can silence playback.
        const studioVolume = clamp(readNumber('ysfm-tx-volume', 70) / 100)
        const listenerVolume = clamp(readNumber('ysfm-listener-volume', 70) / 100)
        const maxVolumeCap = clamp(readNumber('ysfm-max-volume-cap', 100) / 100)
        const sleepUntil = readNumber('ysfm-sleep-until', 0)
        const sleepFade = localStorage.getItem('ysfm-bedtime-fade') === 'true' && sleepUntil > now && sleepUntil - now < 10000 ? clamp((sleepUntil - now) / 10000) : 1
        const alarmStarted = readNumber('ysfm-alarm-started-at', 0)
        const alarmRamp = localStorage.getItem('ysfm-morning-ramp') === 'true' && alarmStarted > 0 && now - alarmStarted < 60000 ? clamp((now - alarmStarted) / 60000) : 1
        const shakeMuted = localStorage.getItem('ysfm-shake-muted') === 'true'
        const settings = (() => { try { return JSON.parse(localStorage.getItem('ysfm-settings-v1') || '{}') } catch { return {} } })()
        const nightCap = settings.nightVolumeLimiter === true ? 0.45 : 1
        const outputGain = shakeMuted ? 0 : clamp(trackGain(track, now) * volume * studioVolume * listenerVolume * maxVolumeCap * nightCap * sleepFade * alarmRamp)
        el.volume = outputGain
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
    const reconnect = () => {
      const tracks = data?.tracks ?? []
      for (const slot of slots.current) {
        if (!slot.uid) continue
        const track = tracks.find(item => item.uid === slot.uid)
        if (!track) continue
        try { slot.el.load(); if (playing && Date.now() + offset.current >= track.startAt) void slot.el.play().catch(() => {}) } catch {}
      }
    }
    window.addEventListener('ysfm-network-reconnect', reconnect)
    return () => window.removeEventListener('ysfm-network-reconnect', reconnect)
  }, [data, playing])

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
    for (const s of slots.current) { s.el.pause(); s.el.removeAttribute('src'); s.el.load(); s.el.remove() }
    slots.current = []
    staticNoise.current?.source.stop()
    void staticNoise.current?.context.close()
    staticNoise.current = null
  }, [])

  return { ...state, unlock }
}
