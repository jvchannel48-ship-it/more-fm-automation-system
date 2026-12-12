'use client'

import {useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import {ArrowLeft,Search,Play,Pause,Music2,Headphones,Loader2,Radio,ExternalLink,ListMusic} from 'lucide-react'

type Track={id:string;title:string;artist:string;thumbnail:string;duration:string;url:string}
export default function MusicPage(){
 const [query,setQuery]=useState('')
 const [tracks,setTracks]=useState<Track[]>([])
 const [current,setCurrent]=useState<Track|null>(null)
 const [loading,setLoading]=useState(false)
 const [error,setError]=useState('')
 const [searched,setSearched]=useState(false)
 const [playing,setPlaying]=useState(false)
 const [queue,setQueue]=useState<Track[]>([])
 const input=useRef<HTMLInputElement|null>(null)
 const playerFrame=useRef<HTMLIFrameElement|null>(null)
 const togglePlayback=()=>{const frame=playerFrame.current;if(!frame)return;frame.contentWindow?.postMessage(JSON.stringify({event:'command',func:playing?'pauseVideo':'playVideo',args:[]}), 'https://www.youtube-nocookie.com');setPlaying(v=>!v)}
 const search=async(term=query)=>{
  const q=term.trim()
  if(!q)return
  setLoading(true);setError('');setSearched(true);setTracks([]);setCurrent(null);setQueue([]);setPlaying(false)
  try{
   const response=await fetch('/api/music/search?q='+encodeURIComponent(q),{cache:'no-store'})
   const data=await response.json()
   if(!response.ok)throw new Error(data.error||'Hindi makuha ang search results.')
   setTracks(data.tracks||[])
   if(!(data.tracks||[]).length)setError('Walang nahanap. Subukan ang ibang title o artist.')
  }catch(e){setError(e instanceof Error?e.message:'Music search failed.')}
  finally{setLoading(false)}
 }
 const play=(track:Track,list=tracks)=>{
  const ordered=list.length?list:[track]
  setQueue(ordered);setCurrent(track);setPlaying(true)
 }
 const playNext=()=>{
  if(!current||!queue.length)return
  const index=queue.findIndex(t=>t.id===current.id)
  if(index>=0&&index+1<queue.length){setCurrent(queue[index+1]);setPlaying(true)}
  else setPlaying(false)
 }
 const embedPlaylist=current?[current.id,...queue.filter(t=>t.id!==current.id).map(t=>t.id)].join(','):''
 useEffect(()=>{if(!current)return;setPlaying(true)},[current?.id])
 return <main className="mx-auto min-h-screen max-w-3xl space-y-5 px-4 pb-56 pt-5 text-white">
  <div className="flex items-center justify-between"><Link href="/" className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm"><ArrowLeft className="size-4"/> Back</Link><Link href="/podcasts" className="inline-flex items-center gap-2 rounded-xl border border-violet-300/20 bg-violet-300/10 px-3 py-2 text-xs font-bold text-violet-100"><Headphones className="size-4"/> Podcasts</Link></div>
  <header className="relative overflow-hidden rounded-[2rem] border border-cyan-300/20 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-cyan-700/30 via-slate-900 to-zinc-950 p-6 shadow-2xl"><div className="absolute -right-8 -top-10 size-44 rounded-full bg-cyan-300/10 blur-2xl"/><div className="relative flex items-center gap-3"><div className="flex size-14 items-center justify-center rounded-2xl border border-white/10 bg-white/10"><Music2 className="size-8 text-cyan-200"/></div><div><p className="text-xs font-semibold uppercase tracking-[.2em] text-cyan-200">HOME RADIO PHILIPPINES</p><h1 className="text-3xl font-black">Music</h1><p className="text-xs text-cyan-100/70">Search songs and play your YouTube music queue.</p></div></div></header>
  <form className="flex gap-2" onSubmit={e=>{e.preventDefault();void search()}}><div className="relative min-w-0 flex-1"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400"/><input ref={input} value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search song title, artist..." className="w-full rounded-2xl border border-white/10 bg-zinc-900 py-4 pl-10 pr-3 text-sm outline-none focus:border-cyan-300/50"/></div><button disabled={loading||!query.trim()} className="rounded-2xl bg-cyan-300 px-5 text-sm font-black text-slate-950 shadow-lg shadow-cyan-950/40 disabled:opacity-50">{loading?<Loader2 className="size-5 animate-spin"/>:'Search'}</button></form>
  {current&&<section className="overflow-hidden rounded-3xl border border-cyan-300/20 bg-gradient-to-br from-slate-900 to-cyan-950/40 p-4 shadow-xl"><div className="mb-3 flex items-center gap-2"><span className="size-2 animate-pulse rounded-full bg-emerald-400"/><span className="text-xs font-bold uppercase tracking-widest text-cyan-100">Now playing</span></div><div className="flex items-center gap-3"><img src={current.thumbnail} alt="" className="size-16 rounded-xl object-cover"/><div className="min-w-0 flex-1"><p className="truncate font-bold">{current.title}</p><p className="truncate text-xs text-zinc-400">{current.artist}</p></div><button onClick={togglePlayback} className="flex size-11 items-center justify-center rounded-full bg-cyan-300 text-slate-950">{playing?<Pause className="size-5"/>:<Play className="size-5"/>}</button></div><div className="mt-4 overflow-hidden rounded-xl bg-black/30"><iframe ref={playerFrame} key={current.id} title={'YouTube player: '+current.title} src={'https://www.youtube-nocookie.com/embed/'+current.id+'?autoplay=1&rel=0&playsinline=1&enablejsapi=1&playlist='+encodeURIComponent(embedPlaylist)} className="aspect-video w-full" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/></div><p className="mt-2 text-[11px] text-zinc-400">Gamit ang official YouTube player. Ang next track ay pipiliin sa playlist; maaaring magkaroon ng buffering depende sa connection at availability ng video.</p><a href={current.url} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-cyan-200">Open on YouTube <ExternalLink className="size-3"/></a></section>}
  <section className="space-y-3"><div className="flex items-center justify-between"><h2 className="flex items-center gap-2 text-lg font-black"><ListMusic className="size-5 text-cyan-200"/> Search results</h2><span className="text-xs text-zinc-400">{tracks.length} songs/videos</span></div>{loading&&<div className="flex items-center gap-2 rounded-2xl border border-white/10 p-5 text-sm text-zinc-300"><Loader2 className="size-4 animate-spin"/> Searching music…</div>}{error&&<p className="rounded-2xl border border-rose-300/20 bg-rose-300/5 p-4 text-sm text-rose-200">{error}</p>}{!loading&&!searched&&<div className="rounded-2xl border border-dashed border-white/15 p-8 text-center"><Music2 className="mx-auto mb-3 size-9 text-cyan-200"/><p className="font-bold">Hanap ng paborito mong kanta</p><p className="mt-1 text-xs text-zinc-400">I-type ang title o artist sa search bar sa itaas.</p></div>}{tracks.map((track,i)=><article key={track.id+i} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-zinc-900/80 p-3 shadow-lg transition hover:border-cyan-300/30"><img src={track.thumbnail} alt="" loading="lazy" className="size-14 shrink-0 rounded-xl object-cover"/><div className="min-w-0 flex-1"><p className="line-clamp-2 text-sm font-bold">{track.title}</p><p className="mt-1 truncate text-xs text-zinc-400">{track.artist}{track.duration?' · '+track.duration:''}</p></div><button onClick={()=>play(track)} aria-label={'Play '+track.title} className="flex size-10 shrink-0 items-center justify-center rounded-full bg-cyan-300 text-slate-950 shadow-md shadow-cyan-950/40"><Play className="size-4 fill-current"/></button></article>)}</section>
  <p className="text-center text-[11px] text-zinc-500">Search powered by the API you supplied. Playback is provided by YouTube; availability and playback restrictions are controlled by the video owner and YouTube.</p>
 </main>
}
