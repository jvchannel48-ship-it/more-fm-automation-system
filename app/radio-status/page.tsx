'use client'
import useSWR from 'swr'
import {Activity, Radio, Server, Cpu, MemoryStick, HardDrive, Users, TowerControl, RefreshCw} from 'lucide-react'

type StatusData = {
 status:string; station:string; frequency:string; broadcast:string; transmitterWatts:number|null; transmitterStatus:string;
 server:{platform:string;uptimeSeconds:number;cpuCoresVisible:number;loadAverage:number[];cpuUsagePercent:number|null;cpuNote:string};
 memory:{processRss:number;heapUsed:number;heapTotal:number;systemTotal:number;systemFree:number;note:string};
 storage:{temp:{total:number;free:number;used:number}|null;note:string};
 listeners:{count:number|null;status:string}; sampledAt:string
}
const fetcher=(url:string)=>fetch(url,{cache:'no-store'}).then(r=>{if(!r.ok)throw new Error('Status unavailable');return r.json() as Promise<StatusData>})
const fmt=(n:number)=>{if(!Number.isFinite(n))return '—';const units=['B','KB','MB','GB','TB'];let v=n,i=0;while(v>=1024&&i<units.length-1){v/=1024;i++}return v.toFixed(i===0?0:2)+' '+units[i]}
const Card=({icon:Icon,title,value,detail}:{icon:any;title:string;value:string;detail:string})=><section className="glass-panel rounded-2xl p-4"><div className="mb-3 flex items-center gap-2 text-cyan-200"><Icon className="size-5"/><h2 className="font-semibold">{title}</h2></div><p className="text-xl font-bold">{value}</p><p className="mt-1 text-xs text-muted-foreground">{detail}</p></section>
export default function RadioStatusPage(){
 const {data,error,isLoading,mutate}=useSWR('/api/radio-status',fetcher,{refreshInterval:10000,revalidateOnFocus:true})
 return <main className="mx-auto max-w-3xl space-y-4 px-4 pb-44 pt-5">
  <header className="flex items-center justify-between gap-3"><div><p className="text-xs uppercase tracking-[.22em] text-cyan-200">Live system monitor</p><h1 className="text-2xl font-bold">YS FM Radio Status</h1><p className="text-sm text-muted-foreground">Station, server and resource dashboard</p></div><button onClick={()=>mutate()} className="rounded-xl border border-cyan-300/20 p-3" aria-label="Refresh status"><RefreshCw className="size-5"/></button></header>
  {error&&<div className="rounded-xl border border-red-400/30 bg-red-950/30 p-3 text-sm">Hindi makuha ang server status. Subukan ulit.</div>}
  {isLoading&&!data&&<div className="glass-panel rounded-2xl p-5">Loading radio status…</div>}
  {data&&<>
   <section className="glass-panel rounded-2xl p-4"><div className="flex items-center gap-3"><span className="flex size-12 items-center justify-center rounded-xl bg-emerald-400/15 text-emerald-300"><Radio className="size-7"/></span><div><p className="text-lg font-bold">{data.station}</p><p className="text-sm text-emerald-300">● SERVER {data.status.toUpperCase()}</p></div></div><div className="mt-4 grid grid-cols-2 gap-3"><div><p className="text-xs text-muted-foreground">Frequency</p><p className="text-xl font-bold">{data.frequency.split(' ')[0]}</p><p className="text-xs text-muted-foreground">MHz · online branding</p></div><div><p className="text-xs text-muted-foreground">Broadcast mode</p><p className="font-semibold">{data.broadcast}</p></div></div></section>
   <div className="grid grid-cols-2 gap-3"><Card icon={Server} title="Server" value="ONLINE" detail={data.server.platform+' · uptime '+Math.floor(data.server.uptimeSeconds/60)+' min'}/><Card icon={Users} title="Total Listeners" value={data.listeners.count===null?'Unavailable':String(data.listeners.count)} detail={data.listeners.status}/><Card icon={MemoryStick} title="RAM / App" value={fmt(data.memory.processRss)} detail={'Heap '+fmt(data.memory.heapUsed)+' / '+fmt(data.memory.heapTotal)}/><Card icon={Cpu} title="CPU" value={data.server.cpuUsagePercent===null?'Unavailable':data.server.cpuUsagePercent+'%'} detail={data.server.cpuNote}/><Card icon={HardDrive} title="Temp Storage" value={data.storage.temp?fmt(data.storage.temp.used):'Unavailable'} detail={data.storage.temp?'Free '+fmt(data.storage.temp.free):data.storage.note}/><Card icon={Activity} title="Server Load" value={data.server.loadAverage.map(v=>v.toFixed(2)).join(' / ')} detail="1 / 5 / 15-minute load average (if provided by host)"/></div>
   <section className="glass-panel rounded-2xl p-4"><div className="flex items-center gap-2 text-amber-200"><TowerControl className="size-5"/><h2 className="font-semibold">Signal Tower / Transmitter</h2></div><p className="mt-3 text-2xl font-bold">5,000 watts — Unavailable</p><p className="mt-1 text-sm text-muted-foreground">{data.transmitterStatus}. YS FM is currently shown as an online livestream, not a verified terrestrial FM transmitter.</p></section>
   <p className="text-xs text-muted-foreground">Auto-refresh bawat 10 segundo · Last update: {new Date(data.sampledAt).toLocaleString()}</p>
   <p className="text-xs text-muted-foreground">Note: Ang RAM at temporary storage ay para sa app runtime lamang. Hindi ito total Vercel account quota o cellphone usage. Kailangan ng stream-provider analytics para sa totoong listener count.</p>
  </>}
 </main>
}
