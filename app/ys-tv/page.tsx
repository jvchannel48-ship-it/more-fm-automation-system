'use client'
import {useEffect,useState} from 'react'
import {Search,Play,MonitorPlay,Film,ArrowLeft,LoaderCircle,RefreshCw,ListVideo,ExternalLink} from 'lucide-react'

type VideoItem={id:string;title:string;description:string;channel:string;publishedAt:string;thumbnail:string;url:string;embedUrl:string}
type PlaylistItem={id:string;title:string;description:string;channel:string;thumbnail:string;url:string;embedUrl:string}
type Selected={title:string;channel:string;embedUrl:string;url:string;kind:'video'|'playlist'}
export default function WatchNowPage(){
 const [query,setQuery]=useState('')
 const [searchTerm,setSearchTerm]=useState('')
 const [videos,setVideos]=useState<VideoItem[]>([])
 const [playlists,setPlaylists]=useState<PlaylistItem[]>([])
 const [nextToken,setNextToken]=useState('')
 const [loading,setLoading]=useState(true)
 const [moreLoading,setMoreLoading]=useState(false)
 const [message,setMessage]=useState('')
 const [selected,setSelected]=useState<Selected|null>(null)
 const [tab,setTab]=useState<'videos'|'playlists'>('videos')
 const search=async(term:string,token='')=>{
  if(token)setMoreLoading(true);else{setLoading(true);setVideos([]);setPlaylists([]);setSelected(null)}
  setMessage('')
  try{
   const params=new URLSearchParams();if(term)params.set('q',term);if(token)params.set('pageToken',token)
   const response=await fetch('/api/ys-tv/live?'+params.toString(),{cache:'no-store'})
   const data=await response.json()
   if(!response.ok)throw new Error(data.message||'Betadash search failed')
   setVideos(old=>token?[...old,...(data.items||[])]:data.items||[])
   if(!token)setPlaylists(data.playlists||[])
   setNextToken(data.nextPageToken||'')
   if(!data.items?.length&&!data.playlists?.length)setMessage('Walang result. Subukan ang ibang title o pangalan ng official channel.')
  }catch(error){setMessage(error instanceof Error?error.message:'Hindi ma-load ang YouTube catalog.')}
  finally{setLoading(false);setMoreLoading(false)}
 }
 useEffect(()=>{void search('')},[])
 const playVideo=(v:VideoItem)=>setSelected({title:v.title,channel:v.channel,embedUrl:v.embedUrl,url:v.url,kind:'video'})
 const playPlaylist=(p:PlaylistItem)=>setSelected({title:p.title,channel:p.channel,embedUrl:p.embedUrl,url:p.url,kind:'playlist'})
 return <main className="relative mx-auto min-h-screen max-w-5xl overflow-hidden px-4 pb-36 pt-5">
  <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[560px] bg-[radial-gradient(ellipse_at_50%_0%,rgba(117,53,220,.30),transparent_65%)]"/>
  <header className="mb-5 flex items-center justify-between"><div><div className="flex items-center gap-2 text-xs font-bold tracking-[.3em] text-violet-300"><MonitorPlay className="size-4"/> YS FM ORIGINAL</div><h1 className="mt-1 text-3xl font-black tracking-tight">Watch <span className="bg-gradient-to-r from-violet-400 to-fuchsia-300 bg-clip-text text-transparent">Now</span></h1><p className="mt-1 text-sm text-muted-foreground">Search videos powered by Betadash</p></div><div className="rounded-2xl border border-violet-300/20 bg-violet-400/10 p-3"><Film className="size-7 text-violet-300"/></div></header>
  <form onSubmit={e=>{e.preventDefault();setSearchTerm(query.trim());void search(query.trim())}} className="mb-4 flex gap-2 rounded-2xl border border-white/10 bg-[#171522]/90 p-2 shadow-xl shadow-violet-950/20"><Search className="ml-2 mt-2.5 size-5 shrink-0 text-violet-300"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search movies, full episodes, TV shows…" className="min-w-0 flex-1 bg-transparent px-1 py-2 text-sm outline-none placeholder:text-white/35"/><button type="submit" className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-bold text-white hover:bg-violet-500">Search</button></form>
  {selected&&<section className="mb-6 overflow-hidden rounded-3xl border border-violet-300/20 bg-[#090811] shadow-2xl shadow-violet-950/30"><div className="flex items-center justify-between px-4 py-3"><button onClick={()=>setSelected(null)} className="flex items-center gap-2 text-xs text-white/65"><ArrowLeft className="size-4"/> Back to browse</button><span className="rounded-full bg-red-500/15 px-2 py-1 text-[10px] font-bold tracking-wider text-red-300">YOUTUBE PLAYER</span></div><div className="aspect-video bg-black"><iframe key={selected.embedUrl} className="h-full w-full" src={selected.embedUrl+'?autoplay=1&playsinline=1&rel=0'} title={selected.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/></div><div className="p-4"><h2 className="text-lg font-bold">{selected.title}</h2><p className="mt-1 text-xs text-white/50">{selected.channel} · {selected.kind==='playlist'?'Playlist':'Video'}</p><a className="mt-3 inline-flex items-center gap-1 text-xs text-violet-300 underline" href={selected.url} target="_blank" rel="noreferrer">Open on YouTube <ExternalLink className="size-3"/></a></div></section>}
  <div className="mb-5 flex gap-2"><button onClick={()=>setTab('videos')} className={'rounded-full px-4 py-2 text-xs font-semibold '+(tab==='videos'?'bg-white text-black':'border border-white/10 bg-white/5 text-white/70')}>Videos · {videos.length}</button><button onClick={()=>setTab('playlists')} className={'flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold '+(tab==='playlists'?'bg-white text-black':'border border-white/10 bg-white/5 text-white/70')}><ListVideo className="size-3.5"/> Playlists · {playlists.length}</button></div>
  <section><div className="mb-3 flex items-end justify-between"><div><h2 className="text-xl font-bold">{searchTerm?'Betadash search results':'Discover videos'}</h2><p className="text-xs text-muted-foreground">Betadash search · YouTube embedded playback</p></div><button onClick={()=>void search(searchTerm)} className="rounded-lg border border-white/10 p-2 text-white/60"><RefreshCw className="size-4"/></button></div>
  {loading?<div className="flex items-center justify-center gap-2 py-12 text-sm text-white/55"><LoaderCircle className="size-5 animate-spin"/> Searching Betadash…</div>:message?<div className="rounded-2xl border border-dashed border-white/15 p-8 text-center text-sm text-white/60">{message}</div>:tab==='videos'?videos.length===0?<div className="rounded-2xl border border-dashed border-white/15 p-8 text-center text-sm text-white/50">Walang videos sa search na ito.</div>:<div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{videos.map(v=><article key={v.id} className="overflow-hidden rounded-2xl border border-white/10 bg-[#171522]/85 shadow-lg"><button onClick={()=>playVideo(v)} className="group relative block aspect-video w-full overflow-hidden bg-black text-left"><img src={v.thumbnail} alt="" loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-105"/><span className="absolute inset-0 flex items-center justify-center bg-black/15"><span className="flex size-11 items-center justify-center rounded-full bg-white/90 text-black shadow-xl"><Play className="ml-0.5 size-5 fill-current"/></span></span></button><div className="p-3"><button onClick={()=>playVideo(v)} className="line-clamp-2 min-h-10 w-full text-left text-sm font-bold">{v.title}</button><p className="mt-1 truncate text-[11px] text-white/45">{v.channel}</p><button onClick={()=>playVideo(v)} className="mt-3 flex w-full items-center justify-center gap-1 rounded-lg bg-violet-600 px-2 py-2 text-[11px] font-bold text-white"><Play className="size-3"/> Play</button></div></article>)}</div>:playlists.length===0?<div className="rounded-2xl border border-dashed border-white/15 p-8 text-center text-sm text-white/50">Walang playlist sa search na ito.</div>:<div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{playlists.map(p=><article key={p.id} className="overflow-hidden rounded-2xl border border-white/10 bg-[#171522]/85 shadow-lg"><button onClick={()=>playPlaylist(p)} className="group relative block aspect-video w-full overflow-hidden bg-black text-left"><img src={p.thumbnail} alt="" loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-105"/><span className="absolute inset-0 flex items-center justify-center bg-black/25"><span className="flex size-11 items-center justify-center rounded-full bg-white/90 text-black shadow-xl"><ListVideo className="size-5"/></span></span></button><div className="p-3"><button onClick={()=>playPlaylist(p)} className="line-clamp-2 min-h-10 w-full text-left text-sm font-bold">{p.title}</button><p className="mt-1 truncate text-[11px] text-white/45">{p.channel}</p><button onClick={()=>playPlaylist(p)} className="mt-3 flex w-full items-center justify-center gap-1 rounded-lg bg-violet-600 px-2 py-2 text-[11px] font-bold text-white"><Play className="size-3"/> Play playlist</button></div></article>)}</div>}
  {tab==='videos'&&nextToken&&<button onClick={()=>void search(searchTerm,nextToken)} disabled={moreLoading} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 py-3 text-sm font-semibold">{moreLoading?<LoaderCircle className="size-4 animate-spin"/>:'Load more videos'}</button>}
  </section>
  <p className="mt-8 text-center text-[10px] leading-relaxed text-white/35">Search results come from Betadash; selected videos play through the embedded YouTube player. Playback availability, full episodes, and regional restrictions are controlled by each uploader and YouTube. Offline downloads are not provided by this website; use YouTube's official download options where available.</p>
 </main>
}
