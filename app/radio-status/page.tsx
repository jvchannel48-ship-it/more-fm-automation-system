'use client'
import useSWR from 'swr'
import {Activity, Radio, Server, Cpu, MemoryStick, Users, Globe2, Music2, Volume2, SlidersHorizontal} from 'lucide-react'
import {useEffect, useState} from 'react'

type Country = { countryCode: string; count: number }
type StatusData = {
  status: string
  station: string
  frequencyMHz: number
  broadcast: string
  server: { status: string; cpuPercent: number }
  memory: { rssBytes: number; heapUsedBytes: number; heapTotalBytes: number }
  listeners: { total: number; byCountry: Country[]; available: boolean }
}
type NowData = { serverTime: number; offAir: boolean; tracks: { title?: string; artist?: string; startAt: number; duration: number; liveStream?: boolean }[] }
const fetcher = (url: string) => fetch(url, { cache: 'no-store' }).then(r => { if (!r.ok) throw new Error('Status unavailable'); return r.json() })
const fmt = (n: number) => { if (!Number.isFinite(n)) return '—'; const u = ['B','KB','MB','GB','TB']; let v=n,i=0; while(v>=1024&&i<u.length-1){v/=1024;i++} return v.toFixed(i?2:0)+' '+u[i] }
const countryName = (code: string) => { if (code === 'XX') return 'Unknown location'; try { return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) || code } catch { return code } }
const flag = (code: string) => /^[A-Z]{2}$/.test(code) ? String.fromCodePoint(...[...code].map(c => 127397 + c.charCodeAt(0))) : '🌐'
function Card({icon:Icon,title,value,detail}:{icon:any;title:string;value:string;detail:string}) {
 return <section className="glass-panel rounded-2xl p-4"><div className="mb-3 flex items-center gap-2 text-cyan-200"><Icon className="size-5"/><h2 className="font-semibold">{title}</h2></div><p className="text-xl font-bold">{value}</p><p className="mt-1 text-xs text-muted-foreground">{detail}</p></section>
}
export default function RadioStatusPage() {
 const {data,error,isLoading} = useSWR<StatusData>('/api/radio-status',fetcher,{refreshInterval:10000,revalidateOnFocus:true})
 const [volume,setVolume] = useState(70)
 const [quality,setQuality] = useState('normal')
 useEffect(()=>{try{const v=localStorage.getItem('ysfm-listener-volume');if(v!==null)setVolume(Math.max(0,Math.min(100,Number(v)||0)));const q=localStorage.getItem('ysfm-listener-quality');if(q)setQuality(q)}catch{}},[])
 const changeVolume=(value:number)=>{const next=Math.max(0,Math.min(100,value));setVolume(next);try{localStorage.setItem('ysfm-listener-volume',String(next))}catch{}}
 const changeQuality=(value:string)=>{setQuality(value);try{localStorage.setItem('ysfm-listener-quality',value)}catch{}}
 const {data:nowData} = useSWR<NowData>('/api/now',fetcher,{refreshInterval:12000,revalidateOnFocus:true})
 const activeTrack = nowData?.tracks?.find(t => Date.now() >= t.startAt && Date.now() < t.startAt + t.duration*1000)
 const onAir = !!nowData && !nowData.offAir && !!activeTrack
 const liveLabel = <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-red-400"><span className="size-2 rounded-full bg-red-500 shadow-[0_0_10px_rgba(239,68,68,.9)] animate-pulse" />LIVE</span>
 return <main className="mx-auto max-w-3xl space-y-4 px-4 pb-44 pt-5">
  <header><p className="text-xs uppercase tracking-[.22em] text-cyan-200">Live system monitor</p><h1 className="text-2xl font-bold">YS FM Radio Status</h1><p className="mt-1 text-sm text-muted-foreground">Live stream and listener dashboard</p></header>
  {error && <div className="rounded-xl border border-red-400/30 bg-red-950/30 p-3 text-sm">Hindi makuha ang monitoring data. Subukan ulit.</div>}
  {isLoading && !data && <div className="glass-panel rounded-2xl p-5">Loading radio status…</div>}
  {data && <>
   <section className="glass-panel rounded-2xl p-4">
    <div className="flex items-center gap-3"><span className="flex size-12 items-center justify-center rounded-xl bg-emerald-400/15 text-emerald-300"><Radio className="size-7"/></span><div><p className="text-lg font-bold">{data.station}</p><p className="text-sm text-emerald-300">● SERVER {data.server.status.toUpperCase()}</p></div></div>
    <div className="mt-4 grid grid-cols-2 gap-3"><div><p className="text-xs text-muted-foreground">Station Frequency</p><p className="text-2xl font-bold">107.1 MHz</p></div><div><p className="text-xs text-muted-foreground">Broadcast</p><p className="font-semibold">Online Livestream</p></div></div>
   </section>
   <section className="glass-panel overflow-hidden rounded-2xl p-4">
    <div className="flex items-center justify-between gap-2"><div className="flex items-center gap-2"><Activity className="size-5 text-cyan-200"/><h2 className="font-semibold">Live Stream Activity</h2></div>{onAir ? liveLabel : <span className="text-xs text-muted-foreground">IDLE</span>}</div>
    <div className="radio-wave mt-4 flex h-14 items-center justify-between gap-[3px]" aria-label="Animated livestream activity wave">{Array.from({length:42},(_,i)=><span key={i} className="radio-wave-bar" style={{animationDelay:(i*0.055)+'s',opacity:onAir?1:.22}}/>)}</div>
    <div className="mt-3 flex items-center gap-2 text-sm text-muted-foreground"><Music2 className="size-4"/><span className="truncate">{activeTrack ? (activeTrack.title || 'YS FM live audio') + ' · ' + (activeTrack.artist || 'YS FM') : 'Waiting for the next broadcast'}</span></div>
   </section>
   <div className="grid grid-cols-2 gap-3">
    <Card icon={Server} title="Radio Server" value="ONLINE" detail="YS FM web radio runtime"/>
    <Card icon={Users} title="Total Listeners" value={data.listeners.available?String(data.listeners.total):'Unavailable'} detail={data.listeners.available?'Active listeners right now':'Listener analytics unavailable'}/>
    <Card icon={MemoryStick} title="RAM Usage" value={fmt(data.memory.rssBytes)} detail={'Heap '+fmt(data.memory.heapUsedBytes)+' / '+fmt(data.memory.heapTotalBytes)}/>
    <Card icon={Cpu} title="CPU Usage" value={data.server.cpuPercent.toFixed(1)+'%'} detail="Average CPU used by this radio app runtime"/>
    <Card icon={Globe2} title="Listener Countries" value={String(data.listeners.byCountry.length)} detail="Countries with active listeners"/>
   </div>
   <section className="glass-panel rounded-2xl p-4">
    <div className="mb-4 flex items-center gap-2"><SlidersHorizontal className="size-5 text-cyan-200"/><h2 className="font-semibold">Audio Settings</h2></div>
    <div className="space-y-3">
     <div className="flex items-center justify-between"><label htmlFor="listener-volume" className="flex items-center gap-2 text-sm font-medium"><Volume2 className="size-4 text-cyan-200"/>Volume</label><span className="text-sm font-semibold tabular-nums">{volume}%</span></div>
     <input id="listener-volume" type="range" min="0" max="100" step="1" value={volume} onChange={e=>changeVolume(Number(e.target.value))} className="w-full accent-cyan-400"/>
     <div className="flex justify-between text-xs text-muted-foreground"><span>Mute</span><span>Maximum</span></div>
    </div>
    <div className="mt-5 space-y-2">
     <label htmlFor="listener-quality" className="text-sm font-medium">Sound Quality</label>
     <select id="listener-quality" value={quality} onChange={e=>changeQuality(e.target.value)} className="w-full rounded-xl border border-white/10 bg-zinc-900 px-3 py-3 text-sm text-white">
      <option value="low">Low · Data Saver</option><option value="normal">Normal · Balanced</option><option value="high">High · Clear Sound</option>
     </select>
     <p className="text-xs leading-relaxed text-muted-foreground">Volume applies immediately to this browser's YS FM player. Quality selection is saved as your preference; actual data usage and sound bitrate will change only when separate low, normal, and high stream sources are available.</p>
    </div>
   </section>
   <section className="glass-panel rounded-2xl p-4">
    <div className="mb-3 flex items-center gap-2"><Globe2 className="size-5 text-cyan-200"/><h2 className="font-semibold">Listeners by Country</h2></div>
    {!data.listeners.available?<p className="text-sm text-muted-foreground">Listener analytics unavailable.</p>:data.listeners.byCountry.length===0?<p className="text-sm text-muted-foreground">Wala pang active listener na naitala.</p>:<div className="space-y-3">{data.listeners.byCountry.map(c=><div key={c.countryCode} className="flex items-center gap-3"><span className="text-2xl">{flag(c.countryCode)}</span><span className="min-w-0 flex-1 truncate text-sm">{countryName(c.countryCode)}</span><span className="font-semibold tabular-nums">{c.count}</span></div>)}</div>}
   </section>
  </>}
 </main>
}
