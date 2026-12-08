'use client'

import {useEffect,useMemo,useRef,useState} from 'react'
import {ArrowLeft,Headphones,Play,Pause,Radio,Search,Loader2,SkipBack,SkipForward,Heart,Clock3,Podcast} from 'lucide-react'
import Link from 'next/link'

type Episode={title:string;audioUrl:string;published?:string;duration?:string;description?:string}
type Show={id:string;name:string;network:string;category:string;kind:'audio'}
const shows:Show[]=[
 {id:'papa-dudut',name:'Barangay Love Stories · Papa Dudut',network:'Barangay LS 97.1 · GMA Network',category:'Love Stories',kind:'audio'},
 {id:'mga-katas-ng-nakalipas',name:'Mga Katas ng Nakalipas',network:'Love Radio Manila',category:'Radio Drama & Nostalgia',kind:'audio'},
 {id:'dear-love',name:'Dear LOVE',network:'Love Radio Manila',category:'Romance & Radio Drama',kind:'audio'},
 {id:'raqis-secret-files',name:'Raqi’s Secret Files',network:'Love Radio Manila',category:'Real-Life Stories & Drama',kind:'audio'},
 {id:'dear-mor',name:'Dear MOR',network:'MOR Entertainment',category:'Love & Real-Life Stories',kind:'audio'},
 {id:'dzrh-gabi-ng-lagim',name:'Gabi ng Lagim',network:'DZRH',category:'Radio Drama & Horror Stories',kind:'audio'},
 {id:'tv-patrol',name:'TV Patrol',network:'ABS-CBN',category:'News & Current Affairs',kind:'audio'}
]
const prettyDate=(v?:string)=>{if(!v)return 'Release time unavailable';const d=new Date(v);if(Number.isNaN(d.getTime()))return v;return new Intl.DateTimeFormat('en-PH',{timeZone:'Asia/Manila',year:'numeric',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',hour12:true}).format(d)+' PHT'}
export default function PodcastsPage(){
 const [selected,setSelected]=useState('papa-dudut')
 const [search,setSearch]=useState('')
 const [episodes,setEpisodes]=useState<Episode[]>([])
 const [hasMore,setHasMore]=useState(false)
 const [loadingMore,setLoadingMore]=useState(false)
 const [loading,setLoading]=useState(false)
 const [error,setError]=useState('')
 const [current,setCurrent]=useState<Episode|null>(null)
 const [playing,setPlaying]=useState(false)
 const [progress,setProgress]=useState(0)
 const [duration,setDuration]=useState(0)
 const [favorites,setFavorites]=useState<string[]>([])
 const [artwork,setArtwork]=useState<Record<string,string>>({})
 const audio=useRef<HTMLAudioElement|null>(null)
 const active=shows.find(s=>s.id===selected)!
 const filtered=useMemo(()=>shows.filter(s=>(s.name+' '+s.network+' '+s.category).toLowerCase().includes(search.toLowerCase())),[search])
 useEffect(()=>{try{setFavorites(JSON.parse(localStorage.getItem('ysfm-podcast-favorites')||'[]'))}catch{}},[])
 useEffect(()=>{audio.current?.pause();setPlaying(false);setEpisodes([]);let cancelled=false;setLoading(true);setError('');fetch('/api/podcasts?show='+encodeURIComponent(active.id),{cache:'no-store'}).then(r=>{if(!r.ok)throw new Error('Episodes are temporarily unavailable.');return r.json()}).then(d=>{if(!cancelled){setEpisodes(d.episodes||[]);setHasMore((d.episodes||[]).length===150);if(d.image)setArtwork(prev=>({...prev,[active.id]:d.image}))} }).catch(e=>{if(!cancelled)setError(e.message||'Unable to load episodes.')}).finally(()=>{if(!cancelled)setLoading(false)});return()=>{cancelled=true}},[selected])
 const loadOlder=()=>{if(loadingMore||!hasMore)return;setLoadingMore(true);fetch('/api/podcasts?show='+encodeURIComponent(active.id)+'&offset='+episodes.length,{cache:'no-store'}).then(r=>r.json()).then(d=>{const next=d.episodes||[];setEpisodes(prev=>[...prev,...next]);setHasMore(next.length===150)}).catch(()=>setError('Unable to load older episodes right now.')).finally(()=>setLoadingMore(false))}
 const play=(ep:Episode)=>{const el=audio.current;if(!el)return;window.dispatchEvent(new Event('ysfm-podcast-playback'));setCurrent(ep);setProgress(0);el.src=ep.audioUrl;el.load();void el.play().then(()=>setPlaying(true)).catch(()=>{setPlaying(false);setError('Hindi ma-play ang episode. Subukan ulit kapag available ang audio source.')})}
 const toggle=()=>{const el=audio.current;if(!el)return;if(el.paused){void el.play().then(()=>setPlaying(true)).catch(()=>setError('Hindi available ang playback ngayon.'))}else{el.pause();setPlaying(false)}}
 const favorite=()=>{const next=favorites.includes(active.id)?favorites.filter(x=>x!==active.id):[...favorites,active.id];setFavorites(next);localStorage.setItem('ysfm-podcast-favorites',JSON.stringify(next))}
 const seek=(v:number)=>{if(audio.current&&duration){audio.current.currentTime=v;setProgress(v)}}
 const format=(v:number)=>{if(!Number.isFinite(v))return '0:00';return Math.floor(v/60)+':'+String(Math.floor(v%60)).padStart(2,'0')}
 return <main className="mx-auto min-h-screen max-w-3xl space-y-5 px-4 pb-56 pt-5">
  <div className="flex items-center justify-between"><Link href="/" className="inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm"><ArrowLeft className="size-4"/> Home</Link><span className="rounded-full border px-3 py-1 text-xs text-muted-foreground">YS FM Audio</span></div>
  <header className="relative overflow-hidden rounded-3xl border border-violet-300/20 bg-gradient-to-br from-violet-950 via-indigo-950 to-zinc-950 p-5 shadow-2xl"><div className="absolute -right-8 -top-10 size-44 rounded-full bg-fuchsia-400/10 blur-2xl"/><div className="relative flex items-center gap-3"><div className="flex size-14 items-center justify-center rounded-2xl border border-white/10 bg-white/10"><Headphones className="size-8 text-violet-200"/></div><div><p className="text-xs font-semibold uppercase tracking-[.2em] text-violet-200">YS FM 107.1</p><h1 className="text-3xl font-black">Podcasts</h1><p className="text-xs text-violet-100/70">Stories · Drama · News · Talk</p></div></div></header>
  <div className="relative"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search shows and stories..." className="w-full rounded-xl border bg-background py-3 pl-10 pr-3"/></div>
  <section className="space-y-3"><div className="flex items-center justify-between"><h2 className="text-lg font-bold">Discover shows</h2><span className="text-xs text-muted-foreground">{filtered.length} shows</span></div>{filtered.map(show=><article key={show.id} className="overflow-hidden rounded-2xl border bg-card shadow-lg"><button onClick={()=>setSelected(show.id)} className={'flex w-full items-center gap-3 p-4 text-left '+(selected===show.id?'bg-primary/5':'')}><div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-violet-500/25 to-fuchsia-500/10 text-primary">{artwork[show.id]?<img src={artwork[show.id]} alt={show.name+' podcast artwork'} className="size-full object-cover"/>:<Podcast className="size-7"/>}</div><div className="min-w-0 flex-1"><p className="font-bold">{show.name}</p><p className="mt-1 truncate text-xs text-muted-foreground">{show.network} · {show.category}</p></div><span className="text-xs text-muted-foreground">{selected===show.id?'Selected':'Browse'}</span></button>
   {selected===show.id&&<div className="border-t border-white/10 p-3"><div className="mb-3 flex items-center justify-between"><p className="text-sm font-bold">Episodes & archives</p><button onClick={favorite} aria-label="Favorite show" className="rounded-full border p-2"><Heart className={'size-4 '+(favorites.includes(show.id)?'fill-rose-500 text-rose-500':'')}/></button></div>{loading&&<p className="flex items-center gap-2 py-5 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin"/>Loading episodes…</p>}{error&&<p className="py-3 text-sm text-rose-300">{error}</p>}{!loading&&episodes.length===0&&!error&&<p className="py-3 text-sm text-muted-foreground">Walang episode na available sa feed sa ngayon.</p>}<div className="space-y-2">{episodes.map((ep,i)=><button key={ep.audioUrl+i} onClick={()=>play(ep)} className="flex w-full items-center gap-3 rounded-xl bg-muted/50 p-3 text-left transition hover:bg-muted"><span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">{current?.audioUrl===ep.audioUrl&&playing?<Pause className="size-4"/>:<Play className="size-4"/>}</span><span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{ep.title}</span><span className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><Clock3 className="size-3"/><span>Released {prettyDate(ep.published)}</span>{ep.duration?' · '+ep.duration:''}</span></span></button>)}</div>{hasMore&&<button onClick={loadOlder} disabled={loadingMore} className="mt-3 w-full rounded-xl border border-violet-300/30 px-3 py-3 text-sm font-bold">{loadingMore?"Loading older episodes…":"Load older episodes"}</button>}</div>}
  </article>)}</section>
  <audio ref={audio} preload="none" className="hidden" onTimeUpdate={e=>setProgress(e.currentTarget.currentTime)} onLoadedMetadata={e=>setDuration(e.currentTarget.duration||0)} onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onEnded={()=>setPlaying(false)}/>
  {current&&<section className="fixed bottom-[calc(9rem+env(safe-area-inset-bottom))] left-1/2 z-20 w-[min(94vw,44rem)] -translate-x-1/2 rounded-2xl border border-violet-300/25 bg-zinc-950/95 p-3 text-white shadow-2xl backdrop-blur-xl"><div className="flex items-center gap-3"><div className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-violet-400/15">{artwork[active.id]?<img src={artwork[active.id]} alt={active.name+' artwork'} className="size-full object-cover"/>:<Headphones className="size-6 text-violet-200"/>}</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{current.title}</p><p className="truncate text-[11px] text-zinc-400">{active.name}</p></div><button aria-label="Restart episode" onClick={()=>seek(0)} className="p-2"><SkipBack className="size-4"/></button><button aria-label={playing?'Pause':'Play'} onClick={toggle} className="flex size-11 items-center justify-center rounded-full bg-violet-300 text-zinc-950"><span>{playing?<Pause className="size-5"/>:<Play className="size-5"/>}</span></button><button aria-label="Skip forward 30 seconds" onClick={()=>seek(Math.min(duration,progress+30))} className="p-2"><SkipForward className="size-4"/></button></div><div className="mt-2 flex items-center gap-2 text-[10px] text-zinc-400"><span>{format(progress)}</span><input aria-label="Episode progress" type="range" min="0" max={duration||0} value={Math.min(progress,duration||0)} onChange={e=>seek(Number(e.target.value))} className="h-1 min-w-0 flex-1 accent-violet-300"/><span>{format(duration)}</span></div></section>}
 </main>
}
