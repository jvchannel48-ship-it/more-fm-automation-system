'use client'

import {useEffect,useRef,useState} from 'react'
import {ArrowLeft,ChevronDown,Headphones,Play,Pause,Radio,Search,Tv,Loader2,SkipBack,SkipForward} from 'lucide-react'
import Link from 'next/link'

type Episode={title:string;audioUrl:string;published?:string;duration?:string;description?:string;link?:string}
type Show={id:string;name:string;network:string;category:string;kind:'audio'|'video';official:string}
const shows:Show[]=[
 {id:'papa-dudut',name:'Papa Dudut · Barangay Love Stories',network:'Barangay LS 97.1 · GMA Network',category:'Stories & Drama',kind:'audio',official:'https://podcasts.apple.com/ph/podcast/barangay-love-stories/id1101180313'},
 {id:'tv-patrol',name:'TV Patrol',network:'ABS-CBN · TeleRadyo',category:'News & Current Affairs',kind:'audio',official:'https://omny.fm/shows/tv-patrol/playlists/podcast'},
 {id:'mmk',name:'Maalaala Mo Kaya (MMK)',network:'ABS-CBN',category:'Drama & Real Stories',kind:'video',official:'https://www.iwanttfc.com/'},
 {id:'rated-korina',name:'Rated Korina',network:'TV5',category:'Features & Documentary',kind:'video',official:'https://www.tv5.com.ph/shows/rated-korina'}
]
export default function PodcastsPage(){
 const [selected,setSelected]=useState('papa-dudut')
 const [search,setSearch]=useState('')
 const [episodes,setEpisodes]=useState<Episode[]>([])
 const [loading,setLoading]=useState(false)
 const [error,setError]=useState('')
 const [current,setCurrent]=useState<Episode|null>(null)
 const [playing,setPlaying]=useState(false)
 const audio=useRef<HTMLAudioElement|null>(null)
 const active=shows.find(s=>s.id===selected)!
 const filtered=shows.filter(s=>(s.name+' '+s.network+' '+s.category).toLowerCase().includes(search.toLowerCase()))
 useEffect(()=>{if(active.kind!=='audio'){setEpisodes([]);return};let cancelled=false;setLoading(true);setError('');fetch('/api/podcasts?show='+encodeURIComponent(active.id),{cache:'no-store'}).then(r=>{if(!r.ok)throw new Error('Episodes are temporarily unavailable.');return r.json()}).then(d=>{if(!cancelled)setEpisodes(d.episodes||[])}).catch(e=>{if(!cancelled)setError(e.message||'Unable to load episodes.')}).finally(()=>{if(!cancelled)setLoading(false)});return()=>{cancelled=true}},[selected])
 const play=(ep:Episode)=>{const el=audio.current;if(!el)return;setCurrent(ep);el.src=ep.audioUrl;el.load();void el.play().then(()=>setPlaying(true)).catch(()=>{setPlaying(false);setError('This episode cannot be played in this browser or its audio source is unavailable.')})}
 const toggle=()=>{const el=audio.current;if(!el)return;if(el.paused){void el.play().then(()=>setPlaying(true)).catch(()=>setError('Playback is unavailable.'))}else{el.pause();setPlaying(false)}}
 return <main className="mx-auto min-h-screen max-w-3xl space-y-5 px-4 pb-44 pt-5">
  <div className="flex items-center justify-between"><Link href="/" className="inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm"><ArrowLeft className="size-4"/> Home</Link><span className="rounded-full border px-3 py-1 text-xs text-muted-foreground">On-Demand Audio</span></div>
  <header className="rounded-3xl border bg-gradient-to-br from-violet-950/70 to-zinc-950 p-5"><div className="flex items-center gap-3"><div className="flex size-14 items-center justify-center rounded-2xl bg-violet-400/15"><Headphones className="size-8 text-violet-200"/></div><div><p className="text-xs font-semibold uppercase tracking-[.2em] text-violet-200">YS FM 107.1</p><h1 className="text-3xl font-black">Podcasts</h1></div></div><p className="mt-3 text-sm text-zinc-300">Play available episodes directly in this player.</p></header>
  <div className="relative"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search podcasts and programs..." className="w-full rounded-xl border bg-background py-3 pl-10 pr-3"/></div>
  <section className="space-y-3"><h2 className="text-lg font-bold">Featured shows</h2>{filtered.map(show=><article key={show.id} className="overflow-hidden rounded-2xl border bg-card"><button onClick={()=>setSelected(show.id)} className={'flex w-full items-center gap-3 p-4 text-left '+(selected===show.id?'bg-primary/5':'')}><div className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">{show.kind==='audio'?<Headphones className="size-7"/>:<Tv className="size-7"/>}</div><div className="min-w-0 flex-1"><p className="font-bold">{show.name}</p><p className="mt-1 truncate text-xs text-muted-foreground">{show.network} · {show.category}</p></div>{show.kind==='audio'?<Radio className="size-5 text-primary"/>:<Tv className="size-5 text-muted-foreground"/>}</button>
   {selected===show.id&&<div className="border-t border-white/10 p-4">{show.kind==='audio'?<>{loading&&<p className="flex items-center gap-2 py-4 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin"/>Loading latest episodes…</p>}{error&&<p className="py-3 text-sm text-rose-300">{error}</p>}{!loading&&episodes.length===0&&!error&&<p className="py-3 text-sm text-muted-foreground">No playable episodes were returned by the official feed.</p>}<div className="space-y-2">{episodes.map((ep,i)=><button key={ep.audioUrl+i} onClick={()=>play(ep)} className="flex w-full items-center gap-3 rounded-xl bg-muted/50 p-3 text-left"><span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">{current?.audioUrl===ep.audioUrl&&playing?<Pause className="size-4"/>:<Play className="size-4"/>}</span><span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{ep.title}</span><span className="mt-1 block text-xs text-muted-foreground">{ep.published||'Latest episode'}{ep.duration?' · '+ep.duration:''}</span></span></button>)}</div><a href={show.official} target="_blank" rel="noreferrer" className="mt-3 inline-block text-xs text-primary underline">Official show page</a></>:<><p className="text-sm text-muted-foreground">This broadcaster currently publishes this program as video episodes/clips, not a verified audio podcast feed. Open the official program page to watch.</p><a href={show.official} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground"><Play className="size-4"/> Watch official episodes</a></>}</div>}
  </article>)}</section>
  <section className="sticky bottom-[calc(5rem+env(safe-area-inset-bottom))] rounded-2xl border bg-zinc-950/95 p-3 shadow-xl backdrop-blur"><p className="truncate text-sm font-semibold">{current?.title||'Choose an episode to play'}</p><div className="mt-2 flex items-center gap-3"><button aria-label="Restart episode" disabled={!current} onClick={()=>{if(audio.current)audio.current.currentTime=0}}><SkipBack className="size-5"/></button><button aria-label={playing?'Pause':'Play'} disabled={!current} onClick={toggle} className="flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground">{playing?<Pause className="size-5"/>:<Play className="size-5"/>}</button><button aria-label="Skip forward 30 seconds" disabled={!current} onClick={()=>{if(audio.current)audio.current.currentTime=Math.min(audio.current.duration||0,audio.current.currentTime+30)}}><SkipForward className="size-5"/></button><audio ref={audio} controls className="h-9 min-w-0 flex-1" onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onEnded={()=>setPlaying(false)}/></div></section>
  <p className="text-center text-xs leading-5 text-muted-foreground">Audio is streamed from the broadcasters' published feeds. Playback requires an internet connection.</p>
 </main>
}
