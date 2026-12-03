'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Film, Tv, Radio, LoaderCircle, Maximize, CalendarDays, RotateCw } from 'lucide-react'

type Movie = { id:string; title:string; description:string; channel:string; duration:string; thumbnail:string; url:string; embedUrl:string }
type Program = { start:number; end:number; name:string; genre:string; query:string; episodes:number }
type Ad = { brand:string; line:string; detail:string }

const PROGRAMS:Program[] = [
 {start:5,end:7,name:'Sunrise Cinema',genre:'Family & Feel-Good Movies',query:'family full movie official',episodes:3},
 {start:7,end:9,name:'Drama Classics',genre:'Drama Movies & Series',query:'classic drama full movie official',episodes:3},
 {start:9,end:11,name:'Action Zone',genre:'Action & Adventure',query:'action adventure full movie official',episodes:3},
 {start:11,end:13,name:'Love Stories',genre:'Romance Movies',query:'romance full movie official',episodes:3},
 {start:13,end:15,name:'Comedy Time',genre:'Comedy Movies',query:'comedy full movie official',episodes:3},
 {start:15,end:17,name:'Adventure World',genre:'Adventure & Fantasy',query:'adventure fantasy full movie official',episodes:3},
 {start:17,end:19,name:'Movie Premiere',genre:'Featured Movies',query:'popular full movie official',episodes:3},
 {start:19,end:21,name:'Primetime Cinema',genre:'Drama & Blockbuster Movies',query:'full length movie official channel',episodes:3},
 {start:21,end:23,name:'Night Owl Movies',genre:'Mystery & Suspense',query:'mystery thriller full movie official',episodes:3},
 {start:23,end:25,name:'Midnight Classics',genre:'Classic Movies',query:'public domain classic full movie',episodes:3},
]
const COMMERCIALS:Ad[] = [
 {brand:'YS TV COMMERCIAL 01',line:'A little moment for yourself.',detail:'Your break starts here.'},
 {brand:'YS TV COMMERCIAL 02',line:'Feel good. Look forward.',detail:'A fresh pause between your favorite stories.'},
 {brand:'YS TV COMMERCIAL 03',line:'Make every moment brighter.',detail:'Stay with us for more great movies.'},
 {brand:'YS TV COMMERCIAL 04',line:'More stories are coming up.',detail:'You are watching YS TV.'},
]
function phParts(date=new Date()) {
 const parts=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Manila',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(date)
 return {hour:Number(parts.find(p=>p.type==='hour')?.value||0),minute:Number(parts.find(p=>p.type==='minute')?.value||0)}
}
const SUNDAY_PROGRAMS:Program[] = [
 {start:5,end:7,name:'Sunday Cartoon Morning',genre:'Cartoons & Animated Series',query:'official cartoon full episodes animation',episodes:3},
 {start:7,end:9,name:'Cartoon Favorites',genre:'Cartoons for Everyone',query:'official animated cartoon full episodes',episodes:3},
 {start:9,end:11,name:'Animation Marathon',genre:'Animated Movies & Cartoons',query:'official animated movie full episodes',episodes:3},
 {start:11,end:13,name:'Sunday Cartoon Block',genre:'Classic Cartoons',query:'classic cartoons official full episodes',episodes:3},
 {start:13,end:15,name:'Family Animation',genre:'Family Cartoons',query:'family cartoon full episodes official',episodes:3},
 {start:15,end:16,name:'Cartoon Hour',genre:'Cartoons',query:'cartoon episodes official animation',episodes:3},
 {start:16,end:18,name:'Sunday Action Block',genre:'Action Movies · 4:00 PM–6:00 PM',query:'official action movie full film',episodes:3},
 {start:18,end:20,name:'Sunday Cartoon Evening',genre:'Cartoons & Animation',query:'official cartoon full episodes',episodes:3},
 {start:20,end:22,name:'Animation Night',genre:'Animated Movies',query:'official animated movie full film',episodes:3},
 {start:22,end:25,name:'Late Night Cartoons',genre:'Classic Cartoons',query:'classic animation cartoon official full episodes',episodes:3},
]
function isPhilippineSunday(date:Date) {
 const weekday=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Manila',weekday:'short'}).format(date)
 return weekday==='Sun'
}
function getProgram(hour:number,sunday=false) {
 const h=hour===0?24:hour
 return (sunday?SUNDAY_PROGRAMS:PROGRAMS).find(p=>h>=p.start&&h<p.end)||null
}
function formatTime(hour:number) {
 const h=hour%24
 return `${h%12||12}:00 ${h<12?'AM':'PM'}`
}

declare global { interface Window { YT?:any; onYouTubeIframeAPIReady?:()=>void } }

function LivePlayer({video,onEnded}:{video:Movie|null;onEnded:()=>void}) {
 const host=useRef<HTMLDivElement>(null)
 const player=useRef<any>(null)
 const ended=useRef(onEnded)
 useEffect(()=>{ended.current=onEnded},[onEnded])
 useEffect(()=>{
  if(!video||!host.current)return
  let cancelled=false
  const mount=()=>{
   if(cancelled||!host.current||!window.YT?.Player)return
   if(player.current){try{player.current.destroy()}catch{};player.current=null}
   player.current=new window.YT.Player(host.current,{
    width:'100%',height:'100%',videoId:video.id,
    playerVars:{autoplay:1,playsinline:1,rel:0,controls:0,disablekb:1,fs:0,iv_load_policy:3,modestbranding:1,enablejsapi:1},
    events:{onStateChange:(event:any)=>{if(event.data===0)ended.current()}}
   })
  }
  if(window.YT?.Player)mount()
  else{
   const existing=document.querySelector('script[data-ys-tv-yt-api]')
   if(!existing){const script=document.createElement('script');script.src='https://www.youtube.com/iframe_api';script.dataset.ysTvYtApi='true';document.head.appendChild(script)}
   const previous=window.onYouTubeIframeAPIReady
   window.onYouTubeIframeAPIReady=()=>{previous?.();mount()}
  }
  return()=>{cancelled=true;if(player.current){try{player.current.destroy()}catch{};player.current=null}}
 },[video?.id])
 return <div className="relative aspect-video w-full bg-black"><div ref={host} className="h-full w-full"/><div aria-hidden="true" className="absolute inset-0 z-10 cursor-default"/></div>
}

export default function YSTVPage(){
 const [now,setNow]=useState(new Date())
 const [queue,setQueue]=useState<Movie[]>([])
 const [index,setIndex]=useState(0)
 const [loading,setLoading]=useState(true)
 const [error,setError]=useState('')
 const [commercial,setCommercial]=useState(-1)
 const [adCountdown,setAdCountdown]=useState(12)
 const [lastProgram,setLastProgram]=useState('')
 const adTimer=useRef<ReturnType<typeof setInterval>|null>(null)
 const hour=phParts(now).hour
 const minute=phParts(now).minute
 const sunday=isPhilippineSunday(now)
 const program=getProgram(hour,sunday)
 const offAir=hour<5&&hour>=1
 const current=queue[index]||null

 const loadProgram=useCallback(async(p:Program)=>{
  setLoading(true);setError('');setQueue([]);setIndex(0);setCommercial(-1)
  try{
   const response=await fetch('/api/ys-tv/live?q='+encodeURIComponent(p.query),{cache:'no-store'})
   const data=await response.json()
   if(!response.ok)throw new Error(data.message||'Hindi ma-load ang YS TV program.')
   const items:Movie[]=(data.items||[]).filter((v:Movie)=>v?.id&&v?.title).slice(0,p.episodes)
   if(!items.length)throw new Error('Walang available na authorized video sa kasalukuyang search. Susubukan muli.')
   setQueue(items);setIndex(0);setLastProgram(p.name)
  }catch(e){setError(e instanceof Error?e.message:'Hindi ma-load ang palabas.');}
  finally{setLoading(false)}
 },[])

 useEffect(()=>{const t=setInterval(()=>setNow(new Date()),15000);return()=>clearInterval(t)},[])
 useEffect(()=>{if(program&&program.name!==lastProgram)void loadProgram(program)},[program?.name,lastProgram,loadProgram])

 const nextEpisode=useCallback(()=>{
  if(index+1>=queue.length)return
  setCommercial(0);setAdCountdown(12)
 },[index,queue.length])
 useEffect(()=>{
  if(commercial<0)return
  const timer=setInterval(()=>setAdCountdown(v=>Math.max(0,v-1)),1000)
  return()=>clearInterval(timer)
 },[commercial])
 useEffect(()=>{
  if(commercial<0||adCountdown>0)return
  if(commercial>=3){
   setCommercial(-1)
   setIndex(v=>Math.min(v+1,queue.length-1))
  }else setCommercial(v=>v<0?-1:v+1)
  setAdCountdown(12)
 },[adCountdown,commercial,queue.length])
 const finishAds=()=>{setCommercial(-1);setIndex(v=>Math.min(v+1,queue.length-1))}
 const goFullscreen=()=>{const el=document.getElementById('ys-tv-screen');if(el?.requestFullscreen)void el.requestFullscreen()}
 const rotateScreen=async()=>{
  const el=document.getElementById('ys-tv-screen')
  try{if(el&&!document.fullscreenElement)await el.requestFullscreen()}catch{}
  try{
   const orientation=screen.orientation
   if(orientation?.type?.startsWith('landscape'))orientation.unlock()
   else await orientation?.lock('landscape')
  }catch{}
 }
 const clock=new Intl.DateTimeFormat('en-PH',{timeZone:'Asia/Manila',hour:'numeric',minute:'2-digit',hour12:true}).format(now)
 const schedule=sunday?SUNDAY_PROGRAMS:PROGRAMS
 return <main className="relative min-h-screen overflow-hidden bg-[#070711] px-3 pb-32 pt-5 text-white sm:px-6">
  <div className="pointer-events-none absolute inset-x-0 top-0 h-[560px] bg-[radial-gradient(ellipse_at_50%_0%,rgba(106,52,207,.30),transparent_68%)]"/>
  <div className="relative mx-auto max-w-6xl">
   <header className="mb-5 flex items-center justify-between gap-3">
    <div><div className="flex items-center gap-2 text-[11px] font-black tracking-[.32em] text-violet-300"><Tv className="size-4"/> LIVE TELEVISION</div><h1 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">YS <span className="bg-gradient-to-r from-violet-400 to-fuchsia-300 bg-clip-text text-transparent">TV</span></h1><p className="mt-1 text-xs text-white/50">Your movie channel · Separate from YS FM radio</p></div>
    <div className="rounded-2xl border border-red-400/25 bg-red-500/10 px-3 py-2 text-right"><div className="flex items-center justify-end gap-1.5 text-[10px] font-black tracking-widest text-red-300"><span className="size-2 animate-pulse rounded-full bg-red-400"/> ON AIR</div><div className="mt-1 text-lg font-bold tabular-nums">{clock}</div><div className="text-[9px] text-white/45">PHILIPPINE TIME</div></div>
   </header>
   <section id="ys-tv-screen" className="overflow-hidden rounded-2xl border border-white/10 bg-black shadow-2xl shadow-violet-950/40">
    <div className="flex items-center justify-between border-b border-white/10 bg-[#11101c] px-3 py-2 sm:px-4"><div className="flex items-center gap-2"><span className="rounded bg-red-600 px-2 py-1 text-[9px] font-black tracking-widest">LIVE</span><span className="text-xs font-bold">YS TV · CHANNEL 01</span></div><div className="flex items-center gap-3 text-[10px] text-white/45"><span>16:9 HD</span><button onClick={rotateScreen} aria-label="Rotate TV screen" title="Rotate screen" className="rounded border border-white/10 p-1.5 hover:bg-white/10"><RotateCw className="size-4"/></button><button onClick={goFullscreen} aria-label="Fullscreen" title="Fullscreen" className="rounded p-1.5 hover:bg-white/10"><Maximize className="size-4"/></button></div></div>
    {offAir?<div className="flex aspect-video flex-col items-center justify-center bg-[radial-gradient(ellipse_at_center,#21133d,#050509_70%)] text-center"><Tv className="mb-4 size-12 text-violet-300"/><div className="text-2xl font-black">YS TV</div><div className="mt-2 text-sm text-white/55">SIGN-OFF · BACK AT 5:00 AM</div><div className="mt-1 text-xs text-white/35">Thank you for watching.</div></div>:commercial>=0?<div className="relative flex aspect-video flex-col items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_30%_20%,#6d28d9,#21113e_48%,#080711_100%)] px-6 text-center"><div className="absolute left-4 top-4 rounded bg-white/15 px-2 py-1 text-[9px] font-black tracking-widest">COMMERCIAL BREAK · {commercial+1}/4</div><div className="text-xs font-black tracking-[.35em] text-fuchsia-200">{COMMERCIALS[commercial].brand}</div><div className="mt-5 max-w-xl text-2xl font-black sm:text-4xl">{COMMERCIALS[commercial].line}</div><p className="mt-3 text-sm text-white/65">{COMMERCIALS[commercial].detail}</p><div className="absolute bottom-4 right-4 text-xs tabular-nums text-white/55">Next in {adCountdown}s</div><button onClick={finishAds} className="mt-6 rounded-full border border-white/30 bg-white/10 px-5 py-2 text-xs font-bold hover:bg-white/20">Continue program</button></div>:loading?<div className="flex aspect-video flex-col items-center justify-center gap-3 bg-[#090811] text-sm text-white/60"><LoaderCircle className="size-7 animate-spin text-violet-300"/>Tuning in to YS TV…</div>:error?<div className="flex aspect-video flex-col items-center justify-center bg-[#090811] px-6 text-center"><Film className="mb-3 size-9 text-violet-300"/><div className="font-bold">Program temporarily unavailable</div><p className="mt-2 max-w-md text-xs text-white/45">{error}</p><button onClick={()=>program&&void loadProgram(program)} className="mt-4 rounded-lg bg-violet-600 px-4 py-2 text-xs font-bold">Retry broadcast</button></div>:<LivePlayer key={current?.id||'empty'} video={current} onEnded={nextEpisode}/>}
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#11101c] px-3 py-3 sm:px-4"><div className="min-w-0"><div className="text-[9px] font-bold tracking-[.2em] text-violet-300">{sunday?'SUNDAY SPECIAL · ':''}{program?program.name.toUpperCase():'YS TV BROADCAST'}</div><div className="mt-1 truncate text-sm font-bold">{commercial>=0?'Commercial break':current?.title||'YS TV Live'}</div><div className="mt-0.5 text-[10px] text-white/45">{program?.genre||'Movies and entertainment'}{current?.channel?' · '+current.channel:''}</div></div><div className="flex items-center gap-2"><span className="rounded-lg border border-white/10 px-2 py-1 text-[10px] text-white/55">EP {queue.length?index+1:0}/{queue.length||3}</span></div></div>
   </section>
   <div className="mt-4 grid gap-4 md:grid-cols-[1.3fr_.7fr]">
    <section className="rounded-2xl border border-white/10 bg-white/[.035] p-4"><div className="flex items-center justify-between"><div className="flex items-center gap-2 text-sm font-bold"><CalendarDays className="size-4 text-violet-300"/> {sunday?'SUNDAY TV SCHEDULE':'TODAY\'S TV SCHEDULE'}</div><span className="text-[10px] text-white/40">5:00 AM – 1:00 AM</span></div><div className="mt-3 space-y-2">{schedule.map((p,i)=>{const active=program?.name===p.name;return <div key={p.name} className={'flex items-center gap-3 rounded-xl border px-3 py-2.5 '+(active?'border-violet-400/40 bg-violet-500/10':'border-white/5 bg-black/20')}><div className="w-20 shrink-0 text-[10px] font-bold tabular-nums text-white/55">{formatTime(p.start)}<br/><span className="text-white/30">{formatTime(p.end)}</span></div><div className="min-w-0 flex-1"><div className="truncate text-xs font-bold">{p.name}</div><div className="truncate text-[10px] text-white/40">{p.genre} · 3-part block</div></div>{active?<span className="rounded bg-red-500/15 px-2 py-1 text-[9px] font-black text-red-300">NOW</span>:<span className="text-[9px] text-white/25">UP NEXT</span>}</div>})}</div></section>
    <section className="rounded-2xl border border-white/10 bg-white/[.035] p-4"><div className="flex items-center gap-2 text-sm font-bold"><Radio className="size-4 text-violet-300"/> BROADCAST INFO</div><div className="mt-4 space-y-3"><div className="flex items-center justify-between text-xs"><span className="text-white/45">Channel</span><b>YS TV 01</b></div><div className="flex items-center justify-between text-xs"><span className="text-white/45">Sign-on</span><b>5:00 AM</b></div><div className="flex items-center justify-between text-xs"><span className="text-white/45">Sign-off</span><b>1:00 AM</b></div><div className="flex items-center justify-between text-xs"><span className="text-white/45">Commercials</span><b>4 slots per block</b></div><div className="flex items-center justify-between text-xs"><span className="text-white/45">Auto episodes</span><b>Up to 3 per block</b></div></div><div className="mt-5 rounded-xl bg-violet-500/10 p-3 text-[10px] leading-relaxed text-white/55">YS TV automatically loads scheduled programs and plays available episodes in sequence. Playback availability depends on the original video source. Commercial panels are station placeholders until actual advertiser creatives are supplied.</div></section>
   </div>
   <footer className="mt-6 text-center text-[10px] text-white/30">YS TV · Movie time, all day long · YS FM radio operates separately</footer>
  </div>
 </main>
}
