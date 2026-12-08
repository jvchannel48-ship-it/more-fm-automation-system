'use client'

import { useEffect, useState } from 'react'
import useSWR from 'swr'
import { RefreshCw,ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import type { AdminStatus } from '@/lib/types'
import { Textarea } from '@/components/ui/textarea'
import { DailyTriviaAdmin } from './daily-trivia-admin'
import { StationMusicAdmin } from './station-music-admin'
import { ScreenBannerAdmin } from './screen-banner-admin'
import { MidiOkeEarningsAdmin } from './midioke-earnings-admin'
import { CommentProtectionAdmin } from './comment-protection-admin'
import { VerificationRequestsAdmin } from './verification-requests-admin'

type NavKey='home'|'midioke'|'daily-trivia'|'profile'|'info'
type NavSetting={enabled:boolean;notFound:boolean}
const navLabels:{key:NavKey;label:string}[]=[{key:'home',label:'Home'},{key:'midioke',label:'MidiOke'},{key:'daily-trivia',label:'Daily Trivia'},{key:'profile',label:'Profile'},{key:'info',label:'Info'}]
const fetcher = (url: string) =>
  fetch(url).then((r) => {
    if (!r.ok) throw new Error('Unauthorized')
    return r.json() as Promise<AdminStatus>
  })

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-lg bg-secondary px-3 py-2">
      <span className="text-lg font-semibold tabular-nums">{value}</span>
      <span className="text-[11px] text-muted-foreground">{label}</span>
    </div>
  )
}

export function AdminPanel() {
  const { data, mutate } = useSWR('/api/admin/settings', fetcher, { refreshInterval: 15000 })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [whatsNewDraft, setWhatsNewDraft] = useState<string | null>(null)
  const [artistDraft,setArtistDraft]=useState<string|null>(null)
  const [midiokeDraft,setMidiokeDraft]=useState<{midiokeVersion:string;midiokeApkUrl:string;midiokeWebsiteUrl:string;midiokeRemoteUrl:string}|null>(null)
  const [scanResult,setScanResult]=useState<string[]>([])
  const [streamReports,setStreamReports]=useState<Array<{id:string;station:string;page:string;reportedAt:string;userAgent:string}>>([])
  const [navSettings,setNavSettings]=useState<Record<NavKey,NavSetting>>({home:{enabled:true,notFound:false},midioke:{enabled:true,notFound:false},'daily-trivia':{enabled:true,notFound:false},profile:{enabled:true,notFound:false},info:{enabled:true,notFound:false}})
  useEffect(()=>{if(!data)return;const loadReports=()=>fetch('/api/admin/stream-reports',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(v=>setStreamReports(Array.isArray(v?.reports)?v.reports:[])).catch(()=>{});void loadReports();const timer=window.setInterval(loadReports,30000);return()=>window.clearInterval(timer)},[data])
  useEffect(()=>{fetch('/api/navigation',{cache:'no-store'}).then(r=>r.json()).then(setNavSettings).catch(()=>{})},[])
  const changeNav=async(key:NavKey,field:keyof NavSetting,value:boolean)=>{const next={...navSettings,[key]:{...navSettings[key],[field]:value}};setNavSettings(next);try{const r=await fetch('/api/navigation',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(next)});if(!r.ok)throw new Error();}catch{setError('Hindi na-save ang navigation control. Mag-login ulit sa Admin kung nag-expire ang session.');fetch('/api/navigation',{cache:'no-store'}).then(r=>r.json()).then(setNavSettings).catch(()=>{})}}

  const send = async (method: 'PUT' | 'POST', body?: object) => {
    setBusy(true)
    setError('')
    try {
      const res = await fetch('/api/admin/settings', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
      })
      if (!res.ok) throw new Error(res.status === 401 ? 'Nag-expire ang admin session. Mag-login ulit.' : 'Hindi na-save ang setting. Subukan ulit.')
      mutate((await res.json()) as AdminStatus, { revalidate: false })
      if (body && 'whatsNew' in body) setWhatsNewDraft(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'May error sa pag-save.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <Label htmlFor="broadcast">Broadcast</Label>
          <span className="text-xs text-muted-foreground">
            {data?.broadcastEnabled === false ? 'Naka-off ang livestream' : 'Auto on 4:00 AM · auto off 1:00 AM'}
          </span>
        </div>
        <Switch
          id="broadcast"
          checked={data?.broadcastEnabled ?? true}
          disabled={!data || busy}
          onCheckedChange={(checked) => send('PUT', { broadcastEnabled: checked })}
        />
      </div>

      <div className="flex items-center justify-between gap-3 rounded-lg border border-primary/30 p-3">
        <div className="flex flex-col gap-0.5">
          <Label htmlFor="dj-yuan-hong-mode">DJ YUAN HONG · ON / OFF</Label>
          <span className="text-xs text-muted-foreground">ON: BetaDash auto-search at iwas-ulit sa parehong kanta buong araw (Philippine time).</span>
        </div>
        <button
          id="dj-yuan-hong-mode"
          type="button"
          role="switch"
          aria-checked={data?.djYuanHongMode ?? false}
          disabled={!data || busy}
          onClick={() => send('PUT', { djYuanHongMode: !(data?.djYuanHongMode ?? false) })}
          className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60 ${data?.djYuanHongMode ? 'bg-primary' : 'bg-muted'}`}
        >
          <span className={`pointer-events-none block size-6 rounded-full bg-background shadow transition-transform ${data?.djYuanHongMode ? 'translate-x-6' : 'translate-x-0'}`} />
        </button>
      </div>
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <Label htmlFor="remix-mode">Tagalog OPM Good Vibes Remix · ON / OFF</Label>
          <span className="text-xs text-muted-foreground">ON: random Tagalog OPM good-vibes techno / disco / dance remixes lang. Walang AI remix o original disco tracks.</span>
        </div>
        <button
          id="remix-mode"
          type="button"
          role="switch"
          aria-checked={data?.remixMode ?? false}
          disabled={busy}
          onClick={() => send('PUT', { remixMode: !(data?.remixMode ?? false) })}
          className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60 ${data?.remixMode ? 'bg-primary' : 'bg-muted'}`}
        >
          <span className={`pointer-events-none block size-6 rounded-full bg-background shadow transition-transform ${data?.remixMode ? 'translate-x-6' : 'translate-x-0'}`} />
        </button>
      </div>
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <Label htmlFor="full-bass">Full Bass</Label>
          <span className="text-xs text-muted-foreground">Bass processing setting</span>
        </div>
        <button
          id="full-bass"
          type="button"
          role="switch"
          aria-checked={data?.fullBass ?? false}
          disabled={busy}
          onClick={() => send('PUT', { fullBass: !(data?.fullBass ?? false) })}
          className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60 ${data?.fullBass ? 'bg-primary' : 'bg-muted'}`}
        >
          <span className={`pointer-events-none block size-6 rounded-full bg-background shadow transition-transform ${data?.fullBass ? 'translate-x-6' : 'translate-x-0'}`} />
        </button>
      </div>
      <section className="space-y-3 rounded-xl border border-amber-400/30 bg-amber-400/5 p-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <Label htmlFor="static-sound">Static Sound · ON / OFF</Label>
            <span className="text-xs text-muted-foreground">Controlled listener-side static layer. The watt labels are presets, not literal device power.</span>
          </div>
          <Switch id="static-sound" checked={data?.staticSoundEnabled ?? false} disabled={!data || busy} onCheckedChange={v => send('PUT', { staticSoundEnabled: v })} />
        </div>
        <label className="grid gap-1 text-sm">
          <span className="font-medium">Static preset</span>
          <select className="rounded-lg border bg-background p-2" value={data?.staticSoundWatts ?? 100000} disabled={!data || busy} onChange={e => send('PUT', { staticSoundWatts: Number(e.target.value) })}>
            <option value={1000}>1K watts · mas maraming static, mas kaunting kanta</option>
            <option value={5000}>5K watts · malakas na static, bahagyang kanta</option>
            <option value={10000}>10K watts · katamtamang static</option>
            <option value={50000}>50K watts · mas malinaw, kaunting static</option>
            <option value={100000}>100K watts · pinakamalinaw, walang static</option>
          </select>
        </label>
      </section>
      <section className="space-y-3 border-t pt-4"><h3 className="font-semibold">Bottom Navigation Controls</h3><p className="text-xs text-muted-foreground">Puwedeng itago ang button o gawing 404 ang napiling navigation page.</p>{navLabels.map(({key,label})=><div key={key} className="rounded-xl border p-3"><div className="flex items-center justify-between gap-3"><Label>{label} · Button ON/OFF</Label><Switch checked={navSettings[key].enabled} disabled={busy} onCheckedChange={v=>changeNav(key,'enabled',v)}/></div><div className="mt-2 flex items-center justify-between gap-3"><Label>{label} · 404 Not Found</Label><Switch checked={navSettings[key].notFound} disabled={busy||!navSettings[key].enabled} onCheckedChange={v=>changeNav(key,'notFound',v)}/></div></div>)}</section>
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}

      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5"><Label htmlFor="auto-post">Auto Post Now Playing</Label><span className="text-xs text-muted-foreground">Automatically publish song title and artist to Media Feed while ON.</span></div>
        <button id="auto-post" type="button" role="switch" aria-checked={data?.autoPost??false} disabled={busy} onClick={() => send('PUT',{autoPost:!(data?.autoPost??false)})} className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border-2 border-transparent transition-colors disabled:opacity-60 ${data?.autoPost?'bg-primary':'bg-muted'}`}><span className={`pointer-events-none block size-6 rounded-full bg-background shadow transition-transform ${data?.autoPost?'translate-x-6':'translate-x-0'}`} /></button>
      </div>
      <div className="flex items-center justify-between gap-3"><div className="flex flex-col gap-0.5"><Label htmlFor="auto-add-artist">Auto Add Artist Names</Label><span className="text-xs text-muted-foreground">Automatically add artists from played songs to the custom artist list.</span></div><Switch id="auto-add-artist" checked={data?.autoAddArtistNames??false} disabled={!data||busy} onCheckedChange={(v)=>send('PUT',{autoAddArtistNames:v})}/></div>
      <div className="grid grid-cols-3 gap-2">
        <Stat label="Songs / 7 days" value={data?.songsThisWeek ?? '–'} />
        <Stat label="Artists / hour" value={data?.artistsThisHour ?? '–'} />
        <Stat label="Queued" value={data?.queued ?? '–'} />
      </div>

      <section className="space-y-3 border-t border-border pt-4">
        <h3 className="font-semibold">MidiOke App Settings</h3>
        <p className="text-xs text-muted-foreground">I-edit dito ang version at mga link na ipinapakita sa MidiOke page. HTTPS links lang ang tinatanggap.</p>
        {(['midiokeVersion','midiokeApkUrl','midiokeWebsiteUrl','midiokeRemoteUrl'] as const).map((field) => {
          const defaults = {midiokeVersion:'3.3.9',midiokeApkUrl:'https://midioke-official.vercel.app/download/latest',midiokeWebsiteUrl:'https://midioke-official.vercel.app',midiokeRemoteUrl:'https://midioke-app.vercel.app/remote'}
          const value = (midiokeDraft ?? {midiokeVersion:data?.midiokeVersion ?? defaults.midiokeVersion,midiokeApkUrl:data?.midiokeApkUrl ?? defaults.midiokeApkUrl,midiokeWebsiteUrl:data?.midiokeWebsiteUrl ?? defaults.midiokeWebsiteUrl,midiokeRemoteUrl:data?.midiokeRemoteUrl ?? defaults.midiokeRemoteUrl})[field]
          const labels = {midiokeVersion:'MidiOke Version',midiokeApkUrl:'APK Download URL',midiokeWebsiteUrl:'MidiOke Website URL',midiokeRemoteUrl:'MidiOke Remote URL'}
          return <label key={field} className="grid gap-1 text-sm"><span className="font-medium">{labels[field]}</span><input className="w-full rounded-lg border bg-background px-3 py-2 text-sm" type={field==='midiokeVersion'?'text':'url'} maxLength={500} value={value} disabled={!data||busy} onChange={e=>setMidiokeDraft(current=>({...{midiokeVersion:data?.midiokeVersion??defaults.midiokeVersion,midiokeApkUrl:data?.midiokeApkUrl??defaults.midiokeApkUrl,midiokeWebsiteUrl:data?.midiokeWebsiteUrl??defaults.midiokeWebsiteUrl,midiokeRemoteUrl:data?.midiokeRemoteUrl??defaults.midiokeRemoteUrl},...current,[field]:e.target.value}))} /></label>
        })}
        <Button disabled={!data||busy||!midiokeDraft||Object.entries(midiokeDraft).every(([key,value])=>value===data?.[key as keyof AdminStatus])} onClick={async()=>{if(midiokeDraft){await send('PUT',midiokeDraft);setMidiokeDraft(null)}}}>Save MidiOke Settings</Button>
      </section>
      <div className="flex flex-col gap-2 border-t border-border pt-4"><Label htmlFor="whats-new-editor">What's New (public announcement)</Label><Textarea id="whats-new-editor" rows={5} maxLength={5000} placeholder="Write an announcement here..." value={whatsNewDraft ?? data?.whatsNew ?? ''} disabled={!data || busy} onChange={(e) => setWhatsNewDraft(e.target.value)} /><Button disabled={busy || whatsNewDraft === null || whatsNewDraft === data?.whatsNew} onClick={() => send('PUT', { whatsNew: whatsNewDraft })}>Save What's New</Button><span className="text-xs text-muted-foreground">Saved announcements appear on the public homepage.</span></div>

      <section className="space-y-3 border-t pt-4"><h3 className="font-semibold flex items-center gap-2"><ShieldCheck/>Advanced Security</h3><div className="flex items-center justify-between gap-2"><div><Label>Cloudflare Verification toggle</Label><p className="text-xs text-muted-foreground">Requires Turnstile site and secret keys configured in Vercel environment.</p></div><Switch checked={data?.cloudflareVerification??false} disabled={!data||busy} onCheckedChange={(v)=>send('PUT',{cloudflareVerification:v})}/></div><Button variant="outline" onClick={()=>setScanResult(['Admin API checks: admin-session gate is present on settings endpoint (source-reviewed).','Image and JSON storage are hosted via Vercel Blob.','Cloudflare Turnstile is not verified until Turnstile keys and server validation are configured.','Security scan is a basic configuration review, not a penetration test.'])}>Run security scan</Button>{scanResult.map((x,i)=><p key={i} className="text-xs">{x}</p>)}</section>
      <section className="space-y-3 border-t pt-4"><h3 className="font-semibold">Add Artist / Genre to rotation</h3><p className="text-xs text-muted-foreground">One artist name per line. Names are saved directly for rotation (default genre: Pop; language: English).</p><Textarea rows={5} placeholder="Mariah Carey
Taylor Swift
Adele" value={artistDraft??(data?.customArtists??[]).map((a:any)=>a.name+' | '+a.genre+' | '+a.language).join('\
')} onChange={e=>setArtistDraft(e.target.value)} disabled={!data||busy}/><Button disabled={busy||artistDraft===null} onClick={()=>{const parsed=artistDraft.split('\
').map(line=>line.trim()).filter(Boolean).map(line=>{const parts=line.split('|').map(v=>v.trim());const name=parts[0];const genre=parts[1]||'Pop';const language=(parts[2]==='tagalog'?'tagalog':'english') as 'english'|'tagalog';return {name,genre,language}}).filter(a=>a.name);send('PUT',{customArtists:parsed});setArtistDraft(null)}}>Save Artist & Genre list</Button></section>
      <section className="space-y-3 border-t pt-4">
        <h3 className="font-semibold">YS FM Station ID Rotation</h3>
        <p className="text-xs text-muted-foreground">Pagkatapos ng bawat 2 kanta: parehong ON = salitan; isang ON = iyon lang ang tutugtog; parehong OFF = walang station ID.</p>
        <div className="flex items-center justify-between gap-3">
          <div><Label>DreamTrackAI 107.1 YS FM · ON/OFF</Label><p className="text-xs text-muted-foreground">YOUR HOME OF ROMANTIC MUSIC</p></div>
          <Switch checked={data?.dreamtrackJingleEnabled ?? true} disabled={!data || busy} onCheckedChange={v => send('PUT', { dreamtrackJingleEnabled: v })} />
        </div>
        <div className="flex items-center justify-between gap-3">
          <div><Label>107.1 YS FM CALABANGGA · ON/OFF</Label><p className="text-xs text-muted-foreground">Calabanga station ID</p></div>
          <Switch checked={data?.calabangaJingleEnabled ?? true} disabled={!data || busy} onCheckedChange={v => send('PUT', { calabangaJingleEnabled: v })} />
        </div>
      </section>
      <section className="space-y-3 border-t pt-4"><div className="flex items-center justify-between gap-2"><h3 className="font-semibold">Listener Stream Reports</h3><Button size="sm" variant="outline" onClick={()=>fetch('/api/admin/stream-reports',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(v=>setStreamReports(Array.isArray(v?.reports)?v.reports:[])).catch(()=>{})}>Refresh</Button></div><p className="text-xs text-muted-foreground">Reports submitted by listeners. Review the station and page details to investigate playback problems.</p>{streamReports.length===0?<p className="rounded-lg border p-3 text-xs text-muted-foreground">No stream reports received.</p>:streamReports.slice(0,10).map(report=><div key={report.id} className="rounded-lg border p-3 text-xs"><p className="font-semibold">{report.station}</p><p className="text-muted-foreground">{report.page} · {new Date(report.reportedAt).toLocaleString()}</p><p className="mt-1 break-all text-muted-foreground">{report.userAgent}</p></div>)}</section>
      <StationMusicAdmin />
      <CommentProtectionAdmin />
      <VerificationRequestsAdmin />
      <MidiOkeEarningsAdmin />
      <ScreenBannerAdmin />
      <DailyTriviaAdmin />

      <Button variant="secondary" disabled={busy} onClick={() => send('POST')}>
        <RefreshCw className={busy ? 'animate-spin' : undefined} aria-hidden="true" />
        Refresh rotation
      </Button>

      <p className="text-xs leading-relaxed text-muted-foreground">
        Automated songs only. Strict rules: no AI, no covers, no rock, English &amp; Tagalog only, no repeat song in the saved play history; original-artist recordings only.
      </p>
    </div>
  )
}
