'use client'

import {useMemo,useState} from 'react'
import {Clapperboard,Search,Play,ExternalLink,Maximize2,Minimize2,Film,Heart,Flame,Smile, Tv, Sparkles, X} from 'lucide-react'

const categories=[
 {name:'Short Drama',query:'short drama full episodes',icon:Clapperboard,color:'from-fuchsia-700 to-rose-950',mark:'SD'},
 {name:'HD Movies',query:'full HD movies official channel',icon:Film,color:'from-sky-700 to-blue-950',mark:'HD'},
 {name:'Love & Romance',query:'romance short film full movie',icon:Heart,color:'from-pink-700 to-red-950',mark:'LOVE'},
 {name:'Action & Adventure',query:'action short film full movie',icon:Flame,color:'from-orange-700 to-amber-950',mark:'ACTION'},
 {name:'Comedy & Lifestyle',query:'comedy short film full episodes',icon:Smile,color:'from-yellow-700 to-orange-950',mark:'FUN'},
 {name:'K-Drama & C-Drama',query:'Korean Chinese mini drama official full episodes',icon:Tv,color:'from-violet-700 to-indigo-950',mark:'K/C'},
 {name:'Filipino Stories',query:'Filipino short film full episodes',icon:Sparkles,color:'from-emerald-700 to-teal-950',mark:'PH'}
]
const picks=[
 {title:'Romance Mini Series',sub:'Love • Drama • Episodes',q:'romance mini drama full episodes official'},
 {title:'Billionaire & CEO Stories',sub:'Short Drama • Series',q:'CEO billionaire short drama full episodes'},
 {title:'Mystery & Revenge',sub:'Thriller • Suspense',q:'mystery revenge short drama full episodes'},
 {title:'Pinoy Short Films',sub:'Filipino • Drama',q:'Filipino short film full movie'}
]
function embedUrl(input:string){const v=input.trim();if(/^[\\w-]{11}$/.test(v))return 'https://www.youtube-nocookie.com/embed/'+v+'?playsinline=1&rel=0';try{const u=new URL(v);const list=u.searchParams.get('list');if(list)return 'https://www.youtube-nocookie.com/embed/videoseries?list='+encodeURIComponent(list);let id='';if(u.hostname.includes('youtu.be'))id=u.pathname.split('/').filter(Boolean)[0]||'';else if(u.searchParams.get('v'))id=u.searchParams.get('v')||'';else{const parts=u.pathname.split('/').filter(Boolean);const i=parts.findIndex(x=>['embed','shorts','live'].includes(x));id=i>=0?parts[i+1]||'':''}return /^[\\w-]{11}$/.test(id)?'https://www.youtube-nocookie.com/embed/'+id+'?playsinline=1&rel=0':''}catch{return ''}}
export default function DramaPage(){
 const [search,setSearch]=useState('')
 const [videoInput,setVideoInput]=useState('')
 const [activeVideo,setActiveVideo]=useState('')
 const [videoTitle,setVideoTitle]=useState('Choose a movie or short drama')
 const [mini,setMini]=useState(false)
 const [showPlayer,setShowPlayer]=useState(false)
 const [selected,setSelected]=useState('Short Drama')
 const embed=useMemo(()=>embedUrl(activeVideo),[activeVideo])
 const searchYouTube=(q:string)=>{const term=q.trim();if(!term)return;window.open('https://www.youtube.com/results?search_query='+encodeURIComponent(term),'_blank','noopener,noreferrer')}
 const loadVideo=()=>{const src=embedUrl(videoInput);if(!src){searchYouTube(videoInput);return}setActiveVideo(videoInput);setVideoTitle('YouTube video');setShowPlayer(true);setMini(false)}
 const choose=(name:string,q:string)=>{setSelected(name);setSearch(q);searchYouTube(q)}
 return <main className="mx-auto min-h-screen max-w-5xl space-y-5 px-4 pb-40 pt-5 text-white">
  <header className="flex items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.28em] text-fuchsia-300">YS FM Entertainment</p><h1 className="mt-1 text-3xl font-black tracking-tight">Short Drama</h1><p className="mt-1 text-sm text-zinc-400">Movies, mini-series and short video playlists</p></div><div className="flex size-14 items-center justify-center rounded-2xl border border-fuchsia-300/30 bg-gradient-to-br from-fuchsia-500/30 to-indigo-500/20"><Clapperboard className="size-7 text-fuchsia-200"/></div></header>
  <form onSubmit={e=>{e.preventDefault();searchYouTube(search)}} className="flex gap-2 rounded-2xl border border-white/10 bg-zinc-900 p-2"><Search className="ml-2 mt-2.5 size-5 shrink-0 text-zinc-400"/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search movie, drama, actor or episode..." className="min-w-0 flex-1 bg-transparent px-1 py-2 text-sm outline-none"/><button className="rounded-xl bg-fuchsia-500 px-4 text-sm font-bold text-white">Search</button></form>
  <section className="space-y-3"><div className="flex items-center justify-between"><h2 className="text-lg font-bold">Explore Categories · {selected}</h2><span className="text-xs text-zinc-500">Tap to browse</span></div><div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{categories.map(c=>{const Icon=c.icon;return <button key={c.name} onClick={()=>choose(c.name,c.query)} className={`relative flex min-h-28 flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br ${c.color} p-3 text-left transition active:scale-[.98]`}><span className="flex size-10 items-center justify-center rounded-xl bg-black/25"><Icon className="size-6"/></span><span className="text-sm font-extrabold">{c.name}</span><span className="absolute right-2 top-2 text-[9px] font-black tracking-widest text-white/35">{c.mark}</span></button>})}</div></section>
  <section className="space-y-3"><h2 className="text-lg font-bold">Featured Playlists</h2><div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{picks.map((p,i)=><button key={p.title} onClick={()=>choose(p.title,p.q)} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-zinc-900/80 p-3 text-left"><div className={`flex size-16 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${['from-rose-600 to-violet-950','from-amber-500 to-red-950','from-slate-500 to-indigo-950','from-emerald-600 to-blue-950'][i]}`}><Film className="size-7"/></div><span className="min-w-0 flex-1"><b className="block text-sm">{p.title}</b><small className="text-zinc-400">{p.sub}</small></span><Play className="size-5 text-fuchsia-300"/></button>)}</div></section>
  <section className="space-y-3 rounded-2xl border border-white/10 bg-zinc-900/70 p-4"><div><h2 className="font-bold">Play a YouTube Video</h2><p className="mt-1 text-xs text-zinc-400">Paste a YouTube video, Shorts, or playlist link to play it here in a 16:9 player.</p></div><div className="flex gap-2"><input value={videoInput} onChange={e=>setVideoInput(e.target.value)} placeholder="Paste YouTube link or video ID" className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/50 px-3 py-3 text-sm outline-none focus:border-fuchsia-400"/><button onClick={loadVideo} className="rounded-xl bg-fuchsia-500 px-4 text-sm font-bold">Play</button></div><button onClick={()=>searchYouTube(search||'short drama full episodes')} className="inline-flex items-center gap-2 text-xs font-semibold text-fuchsia-200">Find videos on YouTube <ExternalLink className="size-3"/></button></section>
  {showPlayer&&embed&&<section className="space-y-2"><div className="flex items-center justify-between"><div className="min-w-0"><h2 className="font-bold">Now Playing</h2><p className="truncate text-xs text-zinc-400">{videoTitle}</p></div><button onClick={()=>setShowPlayer(false)} aria-label="Close player" className="rounded-lg p-2 text-zinc-400"><X className="size-4"/></button></div><div className={`relative overflow-hidden rounded-2xl bg-black ${mini?'max-w-xs':'w-full'}`}><div className="aspect-video w-full"><iframe key={embed} title="YS FM Short Drama video" src={`https://www.youtube-nocookie.com/embed/${id}?playsinline=1&rel=0`} className="size-full border-0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/></div></div></section>}
  <p className="text-[11px] leading-relaxed text-zinc-500">Videos are played through YouTube's official embedded player. Some videos may not allow embedding or may be age-restricted; open them on YouTube if playback is blocked.</p>
  {showPlayer&&embed&&<button onClick={()=>setMini(v=>!v)} aria-label="Toggle mini player" className="fixed right-4 top-1/2 z-40 flex size-12 -translate-y-1/2 items-center justify-center rounded-full border border-fuchsia-300/40 bg-zinc-950/95 text-fuchsia-200 shadow-xl transition-transform duration-500" style={{transform:`translateY(-50%) rotate(${mini?180:0}deg)`}}>{mini?<Maximize2 className="size-5"/>:<Minimize2 className="size-5"/>}</button>}
 </main>
}
