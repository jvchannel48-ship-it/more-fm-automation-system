'use client'

import { useEffect, useRef, useState } from 'react'
import { CheckCircle2, CirclePlay, Loader2, ListVideo, Radio, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

type Channel = { id: string; name: string; url: string; format: 'hls' | 'dash'; source: string }
type Library = { channels: Channel[]; activeId: string | null; sources: string[] }
type PreviewWindow = Window & { Hls?: any; dashjs?: any }

const PRESETS = [
  { name: 'Philippine Community IPTV', url: 'https://raw.githubusercontent.com/IPTV-Philippines/IPTV-Philippines/main/ph.m3u' },
  { name: 'Philippines Free-TV Directory', url: 'https://iptv-org.github.io/iptv/countries/ph.m3u' },
]

function IptvVideo({ channel }: { channel: Channel | null }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [status, setStatus] = useState('Pumili ng channel at pindutin ang Test / Play.')
  useEffect(() => {
    const video = videoRef.current
    if (!video || !channel) return
    let engine: any
    let cancelled = false
    const loadScript = (src: string) => new Promise<void>((resolve, reject) => {
      const found = document.querySelector<HTMLScriptElement>(`script[data-iptv-engine="${src}"]`)
      if (found?.dataset.loaded === 'yes') return resolve()
      if (found) { found.addEventListener('load', () => resolve(), { once: true }); found.addEventListener('error', () => reject(new Error('Hindi ma-load ang video engine.')), { once: true }); return }
      const script = document.createElement('script')
      script.src = src
      script.async = true
      script.dataset.iptvEngine = src
      script.onload = () => { script.dataset.loaded = 'yes'; resolve() }
      script.onerror = () => reject(new Error('Hindi ma-load ang video engine.'))
      document.head.appendChild(script)
    })
    const start = async () => {
      try {
        setStatus('Kinokonekta ang stream…')
        if (channel.format === 'hls') {
          const w = window as PreviewWindow
          if (video.canPlayType('application/vnd.apple.mpegurl')) video.src = channel.url
          else {
            await loadScript('https://cdn.jsdelivr.net/npm/hls.js@1.5.18/dist/hls.min.js')
            if (cancelled) return
            if (!w.Hls?.isSupported()) throw new Error('Hindi suportado ng browser ang HLS stream.')
            engine = new w.Hls({ enableWorker: true, lowLatencyMode: true })
            engine.loadSource(channel.url)
            engine.attachMedia(video)
            engine.on(w.Hls.Events.MANIFEST_PARSED, () => { if (!cancelled) { setStatus('Stream loaded. Pindutin ang Play kung hindi kusang magsimula.'); void video.play().catch(() => {}) } })
            engine.on(w.Hls.Events.ERROR, (_event: any, data: any) => { if (data?.fatal && !cancelled) setStatus('Hindi ma-play ang stream. Maaaring offline o restricted ang link.') })
          }
        } else {
          await loadScript('https://cdn.dashjs.org/latest/dash.all.min.js')
          if (cancelled) return
          const w = window as PreviewWindow
          if (!w.dashjs?.MediaPlayer) throw new Error('Hindi available ang DASH player.')
          engine = w.dashjs.MediaPlayer().create()
          engine.initialize(video, channel.url, false)
          engine.on(w.dashjs.MediaPlayer.events.STREAM_INITIALIZED, () => { if (!cancelled) setStatus('Stream loaded. Pindutin ang Play kung hindi kusang magsimula.') })
          engine.on(w.dashjs.MediaPlayer.events.ERROR, () => { if (!cancelled) setStatus('Hindi ma-play ang stream. Maaaring offline o restricted ang link.') })
        }
      } catch (error) { if (!cancelled) setStatus(error instanceof Error ? error.message : 'Hindi ma-test ang stream.') }
    }
    void start()
    return () => { cancelled = true; try { engine?.destroy?.() } catch {}; video.pause(); video.removeAttribute('src'); video.load() }
  }, [channel?.id])
  return <div className="space-y-2">
    <video ref={videoRef} controls playsInline className="aspect-video w-full rounded-lg bg-black" />
    <p className="text-xs text-muted-foreground">{status}</p>
  </div>
}

export function IptvAdmin() {
  const [library, setLibrary] = useState<Library>({ channels: [], activeId: null, sources: [] })
  const [preview, setPreview] = useState<Channel | null>(null)
  const [loading, setLoading] = useState(false)
  const [busySource, setBusySource] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [customUrl, setCustomUrl] = useState('')

  const refresh = async () => {
    const response = await fetch('/api/ys-tv/playlist', { cache: 'no-store' })
    if (!response.ok) throw new Error('Hindi ma-load ang IPTV library.')
    setLibrary(await response.json())
  }
  useEffect(() => { void refresh().catch(e => setError(e.message)) }, [])

  const importPlaylist = async (name: string, url: string) => {
    setBusySource(url); setError(''); setMessage('')
    try {
      const response = await fetch('/api/ys-tv/playlist', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, url }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Hindi ma-import ang playlist.')
      setLibrary(data)
      setMessage(`Na-import ang ${data.imported} Philippine channel entries. I-test muna bago i-select.`)
    } catch (e) { setError(e instanceof Error ? e.message : 'May error sa import.') }
    finally { setBusySource('') }
  }

  const selectChannel = async (channel: Channel) => {
    setError(''); setMessage('')
    try {
      const response = await fetch('/api/ys-tv/playlist', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ activeId: channel.id }) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Hindi ma-select ang channel.')
      setLibrary(data)
      setMessage(`${channel.name} ang napiling channel para sa YS TV.`)
    } catch (e) { setError(e instanceof Error ? e.message : 'Hindi ma-save ang selection.') }
  }

  return <section className="space-y-4 border-t pt-4">
    <div className="flex items-center gap-2"><Radio className="size-5 text-primary" /><h3 className="font-semibold">YS TV · IPTV Playlist Manager</h3></div>
    <p className="text-xs text-muted-foreground">Mag-import ng Philippine playlist, i-preview ang channel, at piliin lang kapag gumagana. Ang selected channel ang ipapalabas sa YS TV.</p>
    <div className="space-y-2 rounded-xl border p-3">
      <Label>GitHub Philippine playlist sources</Label>
      {PRESETS.map(item => <div key={item.url} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/50 p-2">
        <div className="min-w-0 flex-1"><p className="text-sm font-medium">{item.name}</p><p className="break-all text-[10px] text-muted-foreground">{item.url}</p></div>
        <Button size="sm" variant="outline" disabled={!!busySource} onClick={() => importPlaylist(item.name, item.url)}>{busySource === item.url ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />} Import</Button>
      </div>)}
      <div className="space-y-2 border-t pt-3"><Label htmlFor="iptv-custom-url">Custom GitHub M3U URL</Label><Input id="iptv-custom-url" placeholder="https://raw.githubusercontent.com/..." value={customUrl} onChange={e => setCustomUrl(e.target.value)} /><Button className="w-full" variant="secondary" disabled={!!busySource || !customUrl.trim()} onClick={() => importPlaylist('Custom Philippine playlist', customUrl.trim())}>Import custom playlist</Button></div>
    </div>
    {preview && <div className="space-y-2 rounded-xl border border-primary/40 p-3"><div className="flex items-center justify-between gap-2"><p className="font-semibold">{preview.name} · Test preview</p><Button size="sm" variant="ghost" onClick={() => setPreview(null)}>Close</Button></div><IptvVideo channel={preview} /></div>}
    <div className="space-y-2"><div className="flex items-center justify-between"><Label>Imported Philippine channels ({library.channels.length})</Label><Button size="sm" variant="ghost" onClick={() => void refresh().catch(e => setError(e.message))}>Refresh</Button></div>
      {library.channels.length === 0 ? <p className="rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">Wala pang imported channels. Pumili ng GitHub playlist sa itaas.</p> : library.channels.map(channel => <div key={channel.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3">
        <div className="min-w-0 flex-1"><div className="flex items-center gap-2"><ListVideo className="size-4 shrink-0 text-muted-foreground" /><p className="truncate text-sm font-medium">{channel.name}</p>{library.activeId === channel.id && <CheckCircle2 className="size-4 shrink-0 text-green-500" />}</div><p className="mt-1 text-[10px] text-muted-foreground">{channel.format.toUpperCase()} · {channel.source}</p></div>
        <div className="flex gap-2"><Button size="sm" variant="outline" onClick={() => setPreview(channel)}><CirclePlay className="size-4" /> Test / Play</Button><Button size="sm" disabled={library.activeId === channel.id} onClick={() => selectChannel(channel)}>{library.activeId === channel.id ? 'Selected' : 'Select'}</Button></div>
      </div>)}
    </div>
    {message && <p className="text-xs text-green-600" role="status">{message}</p>}
    {error && <p className="text-xs text-destructive" role="alert">{error}</p>}
    <p className="text-[11px] text-muted-foreground">Paalala: hindi garantiya ng copyright o broadcast rights ang public playlist. I-test ang playback at tiyaking may pahintulot ang stream bago gamitin sa public broadcast.</p>
  </section>
}
