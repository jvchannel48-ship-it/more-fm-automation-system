'use client'
import {useEffect,useMemo,useState} from 'react'
import {Tv,Radio,Clock,PlayCircle,CalendarDays} from 'lucide-react'

type Show={title:string;start:string;end:string;description:string;src?:string}
type Playlist={shows:Show[]}
const fallback:Playlist={shows:[
 {title:'YS TV — Tagalog Movie Playlist',start:'05:00',end:'09:00',description:'Araw-araw na pelikulang Tagalog mula sa playlist na may pahintulot ipalabas.'},
 {title:'Tagalog Movie Matinee',start:'09:00',end:'13:00',description:'Sunod-sunod na pelikula sa YS TV.'},
 {title:'Pinoy Movie Marathon',start:'13:00',end:'18:00',description:'Pang-hapon na movie playlist.'},
 {title:'Primetime Tagalog Movies',start:'18:00',end:'22:00',description:'Pang-gabing pelikula at espesyal na palabas.'},
 {title:'Late Night Movie Replay',start:'22:00',end:'01:00',description:'Ulit ng mga pelikula mula sa daily playlist.'},
]}
const fmt=(n:number)=>String(n).padStart(2,'0')
function manilaNow(){const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Manila',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());return {hour:Number(parts.find(p=>p.type==='hour')?.value||0),minute:Number(parts.find(p=>p.type==='minute')?.value||0)}}
function minutes(s:string){const [h,m]=s.split(':').map(Number);return h*60+m}
function activeShow(shows:Show[],minute:number){return shows.find(s=>{const a=minutes(s.start),b=minutes(s.end);return b>a?minute>=a&&minute<b:minute>=a||minute<b})}
export default function YSTVPage(){
 const [playlist,setPlaylist]=useState<Playlist>(fallback)
 const [now,setNow]=useState(manilaNow)
 const [failed,setFailed]=useState(false)
 useEffect(()=>{fetch('/ys-tv-playlist.json',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(d=>{if(Array.isArray(d?.shows)&&d.shows.length)setPlaylist(d)}).catch(()=>{});const t=window.setInterval(()=>setNow(manilaNow()),15000);return()=>window.clearInterval(t)},[])
 const minute=now.hour*60+now.minute
 const offAir=minute>=60&&minute<300
 const current=useMemo(()=>activeShow(playlist.shows,minute),[playlist.shows,minute])
 const clock=fmt(now.hour)+':'+fmt(now.minute)
 return <main className="mx-auto min-h-screen max-w-4xl space-y-5 px-4 pb-44 pt-5">
  <header className="flex items-center justify-between gap-3"><div className="flex items-center gap-3"><div className="flex size-12 items-center justify-center rounded-2xl bg-primary/15 text-primary"><Tv className="size-7"/></div><div><h1 className="text-2xl font-black tracking-tight">YS TV</h1><p className="text-xs text-muted-foreground">YOUR HOME OF PINOY ENTERTAINMENT</p></div></div><div className="flex items-center gap-2 rounded-full border px-3 py-2 text-xs"><span className={'size-2 rounded-full '+(offAir?'bg-zinc-500':'bg-red-500 animate-pulse')}/>{offAir?'SIGN OFF':'ON AIR'}</div></header>
  <section className="overflow-hidden rounded-3xl border border-white/10 bg-[#08090d] shadow-2xl">
   <div className="relative aspect-video w-full bg-black">
    {!offAir&&current?.src?<video key={current.src} className="h-full w-full object-contain" controls playsInline preload="metadata" src={current.src} onError={()=>setFailed(true)} onCanPlay={()=>setFailed(false)}/>:<div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[radial-gradient(ellipse_at_center,#20232e_0%,#08090d_72%)] p-5 text-center"><div className="flex size-16 items-center justify-center rounded-2xl border border-white/10 bg-white/5"><Tv className="size-9 text-primary"/></div><div className="text-2xl font-black tracking-widest">YS TV <span className="text-primary">107.1</span></div><p className="max-w-sm text-sm text-white/65">{offAir?'SIGN OFF · Babalik ang YS TV ng 5:00 AM':'Handa na ang TV screen'}</p><span className="rounded-full border border-white/15 px-3 py-1 text-[10px] tracking-[.2em] text-white/50">{offAir?'OFF AIR':'PLAYLIST SOURCE NOT SET'}</span></div>}
   </div>
   <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-4 py-3"><div className="min-w-0"><p className="text-xs text-white/50">{offAir?'NEXT SIGN ON · 5:00 AM':'NOW SHOWING'}</p><p className="truncate font-semibold">{offAir?'YS TV Daily Broadcast':current?.title||'YS TV Tagalog Movie Playlist'}</p></div><div className="flex items-center gap-2 text-sm text-white/70"><Clock className="size-4"/>{clock} PHT</div></div>
  </section>
  {failed&&<p className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm">Hindi ma-play ang video source. Tingnan kung valid at may pahintulot ang playlist URL.</p>}
  <section className="space-y-3"><div className="flex items-center justify-between"><h2 className="flex items-center gap-2 text-lg font-bold"><CalendarDays className="size-5 text-primary"/> Araw-araw na Schedule</h2><span className="text-xs text-muted-foreground">Manila time</span></div><div className="rounded-2xl border border-white/10 bg-card p-4"><div className="mb-3 flex items-center justify-between text-sm"><span className="font-semibold">Daily broadcast</span><span className="text-xs text-muted-foreground">5:00 AM – 1:00 AM</span></div><div className="space-y-2">{playlist.shows.map((s,i)=>{const selected=current?.title===s.title&&!offAir;return <div key={s.start+'-'+s.title} className={'flex items-center gap-3 rounded-xl border p-3 '+(selected?'border-primary/60 bg-primary/10':'border-white/5 bg-black/10')}><div className="w-[88px] shrink-0 text-xs font-bold tabular-nums text-primary">{s.start} – {s.end}</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{s.title}</p><p className="line-clamp-1 text-xs text-muted-foreground">{s.description}</p></div>{selected?<span className="rounded-full bg-red-600 px-2 py-1 text-[9px] font-bold tracking-wider text-white">NOW</span>:<PlayCircle className="size-4 shrink-0 text-muted-foreground"/>}</div>})}</div><div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3 text-xs text-muted-foreground"><span>Sign off: 1:00 AM</span><span>Sign on: 5:00 AM</span></div></div></section>
  <p className="text-center text-xs leading-relaxed text-muted-foreground">Ang video playlist ay kailangang maglaman ng mga pelikula o palabas na pagmamay-ari mo o may pahintulot kang i-stream. Walang pirated episodes na awtomatikong kinukuha rito.</p>
 </main>
}
