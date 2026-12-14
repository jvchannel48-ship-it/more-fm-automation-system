'use client'

import {useEffect,useMemo,useRef,useState} from 'react'
import {ArrowLeft,Headphones,Play,Pause,Radio,Search,Loader2,SkipBack,SkipForward,Heart,Clock3,Podcast,Download,CheckCircle2,MoreVertical,Trash2} from 'lucide-react'
import Link from 'next/link'
import {useRouter} from 'next/navigation'

type Episode={title:string;audioUrl:string;published?:string;duration?:string;description?:string}
type Show={id:string;name:string;network:string;category:string;kind:'audio';officialUrl?:string}
const shows:Show[]=[
 {id:'ka-istorya',name:'Ka Istorya Horror',network:'Produced by Papa Dudut',category:'Tagalog Horror Stories',kind:'audio'},
 {id:'kwentong-bayan',name:'Kwentong Bayan: Pinoy Horror Podcast',network:'JD San Juan · TAGM',category:'Pinoy Folklore & Horror',kind:'audio'},
 {id:'ang-ninuno',name:'Ang Ninuno: Pinoy Horror Podcast',network:'JD San Juan · TAGM',category:'Pinoy Horror & Folklore',kind:'audio'},
 {id:'ang-pinuno',name:'Ang Pinuno Horror Podcast',network:'Anthony Steven San Juan · TAGM',category:'Tagalog Horror Stories',kind:'audio'},
 {id:'panaghoy',name:'Panaghoy: Mga Kwentong Kababalaghan',network:'PodHub',category:'Filipino Historical Horror Drama',kind:'audio'},
 {id:'papa-dudut',name:'Barangay Love Stories · Papa Dudut',network:'Barangay LS 97.1 · GMA Network',category:'Love Stories',kind:'audio'},
 {id:'mga-katas-ng-nakalipas',name:'Mga Katas ng Nakalipas',network:'Love Radio Manila',category:'Radio Drama & Nostalgia',kind:'audio'},
 {id:'dear-love',name:'Dear LOVE',network:'Love Radio Manila',category:'Romance & Radio Drama',kind:'audio'},
 {id:'raqis-secret-files',name:'Raqi’s Secret Files',network:'Love Radio Manila',category:'Real-Life Stories & Drama',kind:'audio'},
 {id:'dear-mor',name:'Dear MOR',network:'MOR Entertainment',category:'Love & Real-Life Stories',kind:'audio'},
 {id:'dzrh-gabi-ng-lagim',name:'Gabi ng Lagim',network:'DZRH',category:'Radio Drama & Horror Stories',kind:'audio'},
 {id:'tv-patrol',name:'TV Patrol',network:'ABS-CBN',category:'News & Current Affairs',kind:'audio'},
 {id:'creepymc-pancit',name:'CreepyMc Pancit',network:'Paul Bringuela · TAGM',category:'Tagalog Horror Stories',kind:'audio'},
 {id:'kwentong-takipsilim',name:'Kwentong Takipsilim',network:'Kwentong Takipsilim',category:'Pinoy Horror & Folklore',kind:'audio'},
 {id:'dieem-stories',name:'DieEm Stories',network:'TAGM Marketing Solutions',category:'Tagalog Horror Stories',kind:'audio'},
 {id:'podserye',name:'PodSerye',network:'PodHub',category:'Tagalog Drama & Love Stories',kind:'audio'},
 {id:'kwentong-callroom',name:'Kwentong Callroom Podcast',network:'The Pod Network Entertainment',category:'Filipino Conversations & Society',kind:'audio'},
 {id:'24-oras-podcast',name:'24 Oras Podcast',network:'GMA News',category:'News & Current Affairs',kind:'audio'},
 {id:'newsradio-tonight',name:'NewsRadio Tonight',network:'NewsRadio Philippines',category:'News & Current Affairs',kind:'audio'},
 {id:'paano-ba-to',name:'Paano Ba ’To: The Podcast',network:'Bianca Gonzalez',category:'Interviews & Relationships',kind:'audio'},
 {id:'tambalan-podcast',name:'Tambalan Podcast',network:'Nicole Hyala & Titan Gelo · The Pod Network',category:'Comedy & Relationships',kind:'audio'},
 {id:'machong-chismisan',name:'Machong Chismisan',network:'The Pod Network',category:'Comedy & Pop Culture',kind:'audio'},
 {id:'pi-podcast',name:'The P.I. Podcast',network:'PI_PODCASTPH',category:'Philippine News & Culture',kind:'audio'}
]
const prettyDate=(v?:string)=>{if(!v)return 'Release time unavailable';const d=new Date(v);if(Number.isNaN(d.getTime()))return v;return new Intl.DateTimeFormat('en-PH',{timeZone:'Asia/Manila',year:'numeric',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',hour12:true}).format(d)+' PHT'}
export default function PodcastsPage(){
 const router=useRouter()
 const [selected,setSelected]=useState('papa-dudut')
 const [search,setSearch]=useState('')
 const [categoryFilter,setCategoryFilter]=useState('All')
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
 const [audioError,setAudioError]=useState('')
 const [downloadState,setDownloadState]=useState<Record<string,{percent:number;status:'downloading'|'paused'|'done'|'error';received?:number;total?:number;message?:string}>>({})
 const audio=useRef<HTMLAudioElement|null>(null)
 const downloadJobs=useRef(new Map<string,{controller:AbortController|null;chunks:BlobPart[];received:number;total:number}>())
 const [downloadMenu,setDownloadMenu]=useState<string|null>(null)
 const currentRef=useRef<Episode|null>(null)
 const episodesRef=useRef<Episode[]>([])
 useEffect(()=>{const el=document.getElementById('ysfm-podcast-audio') as HTMLAudioElement|null;if(!el)return;audio.current=el;const onTime=()=>{setProgress(el.currentTime);const ep=currentRef.current;try{const prefs=JSON.parse(localStorage.getItem('ysfm-settings-v1')||'{}');if(prefs.podcastAutoResume!==false&&ep){const map=JSON.parse(localStorage.getItem('ysfm-podcast-resume-v1')||'{}');map[ep.audioUrl]=el.currentTime;localStorage.setItem('ysfm-podcast-resume-v1',JSON.stringify(map))}}catch{}};const onMeta=()=>{setDuration(el.duration||0);const ep=currentRef.current;try{const prefs=JSON.parse(localStorage.getItem('ysfm-settings-v1')||'{}');const map=JSON.parse(localStorage.getItem('ysfm-podcast-resume-v1')||'{}');const point=prefs.podcastAutoResume===false?0:Number(map[ep?.audioUrl||'']||0);if(point>5&&Number.isFinite(el.duration)&&point<el.duration-5)el.currentTime=point}catch{}};const onPlay=()=>setPlaying(true);const onPause=()=>setPlaying(false);const onEnded=()=>setPlaying(false);const onError=()=>{setPlaying(false);setAudioError("The publisher's audio file could not be accessed. Try another episode.")};el.addEventListener('timeupdate',onTime);el.addEventListener('loadedmetadata',onMeta);el.addEventListener('play',onPlay);el.addEventListener('pause',onPause);el.addEventListener('ended',onEnded);el.addEventListener('error',onError);return()=>{el.removeEventListener('timeupdate',onTime);el.removeEventListener('loadedmetadata',onMeta);el.removeEventListener('play',onPlay);el.removeEventListener('pause',onPause);el.removeEventListener('ended',onEnded);el.removeEventListener('error',onError)}},[])
 useEffect(()=>{let lock:WakeLockSentinel|null=null;let cancelled=false;const release=()=>{if(lock){void lock.release().catch(()=>{});lock=null}};const acquire=async()=>{let enabled=false;try{enabled=JSON.parse(localStorage.getItem('ysfm-settings-v1')||'{}').stayAwake===true}catch{};if(!enabled||!playing||document.visibilityState!=='visible'||!('wakeLock' in navigator)){release();return}try{lock=await (navigator as Navigator & {wakeLock:{request:(type:'screen')=>Promise<WakeLockSentinel>}}).wakeLock.request('screen');if(cancelled)release()}catch{release()}};const onVisibility=()=>{if(document.visibilityState==='visible')void acquire();else release()};void acquire();document.addEventListener('visibilitychange',onVisibility);const onSettings=()=>void acquire();window.addEventListener('ysfm-settings-updated',onSettings);return()=>{cancelled=true;release();document.removeEventListener('visibilitychange',onVisibility);window.removeEventListener('ysfm-settings-updated',onSettings)}},[playing])
 const active=shows.find(s=>s.id===selected)!
 const filtered=useMemo(()=>shows.filter(s=>{const matchesSearch=(s.name+' '+s.network+' '+s.category).toLowerCase().includes(search.toLowerCase());const x=s.category.toLowerCase();const matchesCategory=categoryFilter==='All'||(categoryFilter==='Drama & Love'&&(x.includes('drama')||x.includes('love')||x.includes('romance')))||(categoryFilter==='Horror'&&(x.includes('horror')||x.includes('folklore')))||(categoryFilter==='News'&&x.includes('news'))||(categoryFilter==='Talk & Comedy'&&(x.includes('comedy')||x.includes('conversation')||x.includes('interview')||x.includes('society')));return matchesSearch&&matchesCategory}),[search,categoryFilter])
 useEffect(()=>{try{setFavorites(JSON.parse(localStorage.getItem('ysfm-podcast-favorites')||'[]'))}catch{};if(typeof indexedDB!=='undefined'){const req=indexedDB.open('ysfm-podcast-downloads',1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('episodes'))req.result.createObjectStore('episodes',{keyPath:'id'})};req.onsuccess=()=>{const db=req.result;const get=db.transaction('episodes','readonly').objectStore('episodes').getAll();get.onsuccess=()=>{const saved=get.result||[];setDownloadState(prev=>({...prev,...Object.fromEntries(saved.map((x:{id:string})=>[x.id,{percent:100,status:'done' as const}]))}));db.close()};get.onerror=()=>db.close()}}},[])
 useEffect(()=>{let cancelled=false;fetch('/api/podcasts/catalog',{cache:'force-cache'}).then(r=>r.ok?r.json():null).then(d=>{if(!cancelled&&d?.artwork){setArtwork(prev=>({...d.artwork,...prev}))}}).catch(()=>{});return()=>{cancelled=true}},[])
 useEffect(()=>{setEpisodes([]);episodesRef.current=[];let cancelled=false;setLoading(true);setError('');fetch('/api/podcasts?show='+encodeURIComponent(active.id),{cache:'no-store'}).then(r=>{if(!r.ok)throw new Error('Episodes are temporarily unavailable.');return r.json()}).then(d=>{if(!cancelled){setEpisodes(d.episodes||[]);episodesRef.current=d.episodes||[];try{localStorage.setItem('ysfm-podcast-queue-v1',JSON.stringify((d.episodes||[]).map((x:Episode)=>({audioUrl:x.audioUrl,title:x.title,published:x.published,duration:x.duration,showName:active.name,showId:active.id,artworkUrl:artwork[active.id]||''}))))}catch{};setHasMore((d.episodes||[]).length===150);if(d.image)setArtwork(prev=>({...prev,[active.id]:d.image}))} }).catch(e=>{if(!cancelled)setError(e.message||'Unable to load episodes.')}).finally(()=>{if(!cancelled)setLoading(false)});return()=>{cancelled=true}},[selected])
 const loadOlder=()=>{if(loadingMore||!hasMore)return;setLoadingMore(true);fetch('/api/podcasts?show='+encodeURIComponent(active.id)+'&offset='+episodes.length,{cache:'no-store'}).then(r=>r.json()).then(d=>{const next=d.episodes||[];setEpisodes(prev=>{const merged=[...prev,...next];episodesRef.current=merged;try{localStorage.setItem('ysfm-podcast-queue-v1',JSON.stringify(merged.map(x=>({audioUrl:x.audioUrl,title:x.title,published:x.published,duration:x.duration,showName:active.name,showId:active.id,artworkUrl:artwork[active.id]||''}))))}catch{};return merged});setHasMore(next.length===150)}).catch(()=>setError('Unable to load older episodes right now.')).finally(()=>setLoadingMore(false))}
 const saveDownloadedEpisode=async(ep:Episode,blob:Blob)=>{
  await new Promise<void>((resolve,reject)=>{const req=indexedDB.open('ysfm-podcast-downloads',1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('episodes'))req.result.createObjectStore('episodes',{keyPath:'id'})};req.onerror=()=>reject(req.error||new Error('Could not open offline storage.'));req.onsuccess=()=>{const db=req.result;const tx=db.transaction('episodes','readwrite');tx.objectStore('episodes').put({id:ep.audioUrl,title:ep.title,show:active.name,showId:active.id,artworkUrl:artwork[active.id]||'',published:ep.published,duration:ep.duration,type:blob.type,blob,savedAt:Date.now()});tx.oncomplete=()=>{db.close();resolve()};tx.onerror=()=>{db.close();reject(tx.error||new Error('Could not save the episode.'))}}})
 }
 const downloadEpisode=async(ep:Episode)=>{
  const existing=downloadState[ep.audioUrl];if(existing?.status==='done'||existing?.status==='downloading')return
  setAudioError('')
  let job=downloadJobs.current.get(ep.audioUrl)
  if(!job){job={controller:null,chunks:[],received:0,total:0};downloadJobs.current.set(ep.audioUrl,job)}
  const controller=new AbortController();job.controller=controller
  const prefs=(()=>{try{return JSON.parse(localStorage.getItem('ysfm-settings-v1')||'{}')}catch{return {}}})()
  const faster=prefs.fasterPodcastDownloads!==false
  setDownloadState(prev=>({...prev,[ep.audioUrl]:{...prev[ep.audioUrl],status:'downloading',message:undefined}}))
  try{
   let response:Response
   if(faster){
    // Probe byte-range support first. Compatible hosts can deliver four parts concurrently.
    let probe:Response|undefined
    for(let attempt=0;attempt<2;attempt++){try{probe=await fetch('/api/podcasts/download?url='+encodeURIComponent(ep.audioUrl),{cache:'no-store',headers:{Range:'bytes=0-0'},signal:controller.signal});break}catch(error){if(attempt===1)throw error}}
    if(!probe||!probe.ok)throw new Error('This episode is not available for download.')
    const rangeMatch=(probe.headers.get('content-range')||'').match(/bytes\\s+\\d+-\\d+\\/(\\d+)/i)
    const total=Number(rangeMatch?.[1]||0)
    if(probe.status===206&&total>8*1024*1024){
     await probe.body?.cancel()
     job.chunks=[];job.received=0;job.total=total
     const parts:Blob[]=[]
     const count=4
     const chunkSize=Math.ceil(total/count)
     let received=0
     let segmentError:unknown=null
     await Promise.all(Array.from({length:count},async(_,index)=>{
      try{
       const first=index*chunkSize, last=Math.min(total-1,first+chunkSize-1)
       if(first>=total)return
       let part:Response|undefined
       for(let attempt=0;attempt<2;attempt++){try{part=await fetch('/api/podcasts/download?url='+encodeURIComponent(ep.audioUrl),{cache:'no-store',headers:{Range:'bytes='+first+'-'+last},signal:controller.signal});if(part.status!==206)throw new Error('The podcast host does not support fast segmented downloads.');break}catch(error){if(attempt===1)throw error}}
       if(!part)throw new Error('A download segment could not be started.')
       const blob=await part.blob()
       if(blob.size!==last-first+1)throw new Error('A download segment was incomplete.')
       parts[index]=blob;received+=blob.size;job!.received=received
       setDownloadState(prev=>({...prev,[ep.audioUrl]:{percent:Math.min(99,Math.floor(received/total*100)),status:'downloading',received,total}}))
      }catch(error){segmentError=error}
     }))
     if(segmentError)throw segmentError
     const blob=new Blob(parts,{type:probe.headers.get('content-type')||'audio/mpeg'})
     if(blob.size!==total)throw new Error('The downloaded audio file is incomplete. Please retry.')
     try{await navigator.storage?.persist?.()}catch{}
     await saveDownloadedEpisode(ep,blob)
     downloadJobs.current.delete(ep.audioUrl)
     setDownloadState(prev=>({...prev,[ep.audioUrl]:{percent:100,status:'done',received:blob.size,total:blob.size}}))
     return
    }
    if(probe.status===206){await probe.body?.cancel();response=await fetch('/api/podcasts/download?url='+encodeURIComponent(ep.audioUrl),{cache:'no-store',signal:controller.signal})}
    else response=probe
   }else{
    response=await fetch('/api/podcasts/download?url='+encodeURIComponent(ep.audioUrl),{cache:'no-store',signal:controller.signal})
   }
   if(!response.ok||!response.body)throw new Error('This episode is not available for download.')
   const responseLength=Number(response.headers.get('content-length')||0)
   job.total=responseLength;job.received=0;job.chunks=[]
   const reader=response.body.getReader()
   while(true){const {done,value}=await reader.read();if(done)break;job.chunks.push(value);job.received+=value.byteLength;setDownloadState(prev=>({...prev,[ep.audioUrl]:{percent:job!.total?Math.min(99,Math.floor(job!.received/job!.total*100)):0,status:'downloading',received:job!.received,total:job!.total}}))}
   const blob=new Blob(job.chunks,{type:response.headers.get('content-type')||'audio/mpeg'})
   if(!blob.size)throw new Error('The downloaded audio file is empty.')
   try{await navigator.storage?.persist?.()}catch{}
   await saveDownloadedEpisode(ep,blob);downloadJobs.current.delete(ep.audioUrl)
   setDownloadState(prev=>({...prev,[ep.audioUrl]:{percent:100,status:'done',received:blob.size,total:blob.size}}))
  }catch(error){
   if(controller.signal.aborted){setDownloadState(prev=>({...prev,[ep.audioUrl]:{...prev[ep.audioUrl],status:'paused',received:job!.received,total:job!.total,percent:job!.total?Math.floor(job!.received/job!.total*100):0}}));return}
   setDownloadState(prev=>({...prev,[ep.audioUrl]:{...prev[ep.audioUrl],status:'error',message:error instanceof Error?error.message:'Download failed. Try again.'}}))
  }finally{if(job.controller===controller)job.controller=null}
 }
 const pauseDownload=(url:string)=>{downloadJobs.current.get(url)?.controller?.abort();setDownloadState(prev=>({...prev,[url]:{...prev[url],status:'paused'}}))}
 const cancelDownload=(url:string)=>{downloadJobs.current.get(url)?.controller?.abort();downloadJobs.current.delete(url);setDownloadState(prev=>{const next={...prev};delete next[url];return next});setDownloadMenu(null)}
 const deleteDownloaded=async(url:string)=>{const req=indexedDB.open('ysfm-podcast-downloads',1);req.onsuccess=()=>{const db=req.result;const tx=db.transaction('episodes','readwrite');tx.objectStore('episodes').delete(url);tx.oncomplete=()=>db.close();tx.onerror=()=>db.close()};setDownloadState(prev=>({...prev,[url]:{percent:0,status:'error',message:'Downloaded file deleted.'}}));setDownloadMenu(null)}

 const play=(ep:Episode)=>{const el=audio.current;if(!el)return;currentRef.current=ep;try{localStorage.setItem('ysfm-podcast-current-v1',JSON.stringify({audioUrl:ep.audioUrl,title:ep.title,published:ep.published,duration:ep.duration,showName:active.name,showId:active.id}))}catch{};window.dispatchEvent(new CustomEvent('ysfm-podcast-playback',{detail:{...ep,showName:active.name,showId:active.id,artworkUrl:artwork[active.id]||''}}));setCurrent(ep);setAudioError('');setProgress(0);el.src=ep.audioUrl;el.load();void el.play().then(()=>setPlaying(true)).catch(()=>{setPlaying(false);setAudioError('Unable to play this episode. The audio source may be unavailable or blocked by the publisher.');})}
 const toggle=()=>{const el=audio.current;if(!el)return;if(el.paused){void el.play().then(()=>setPlaying(true)).catch(()=>setError('Playback is unavailable right now.'))}else{el.pause();setPlaying(false)}}
 const favorite=()=>{const next=favorites.includes(active.id)?favorites.filter(x=>x!==active.id):[...favorites,active.id];setFavorites(next);localStorage.setItem('ysfm-podcast-favorites',JSON.stringify(next))}
 const seek=(v:number)=>{if(audio.current&&duration){audio.current.currentTime=v;setProgress(v)}}
  const skipSeconds=(()=>{try{return JSON.parse(localStorage.getItem('ysfm-settings-v1')||'{}').podcastSkipSeconds==='15'?15:30}catch{return 30}})()
 const format=(v:number)=>{if(!Number.isFinite(v))return '0:00';return Math.floor(v/60)+':'+String(Math.floor(v%60)).padStart(2,'0')}
 return <main className="mx-auto min-h-screen max-w-3xl space-y-5 px-4 pb-56 pt-5">
  <div className="flex items-center justify-between"><Link href="/" className="inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm"><ArrowLeft className="size-4"/> Back</Link><div className="flex items-center gap-2"><Link href="/downloads" className="inline-flex items-center gap-2 rounded-xl border border-emerald-300/20 bg-emerald-300/10 px-3 py-2 text-xs font-bold text-emerald-200"><Download className="size-4"/> Downloads</Link></div></div>
  <header className="relative overflow-hidden rounded-[2rem] border border-violet-300/20 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-fuchsia-700/30 via-indigo-950 to-zinc-950 p-6 shadow-2xl"><div className="absolute -right-8 -top-10 size-44 rounded-full bg-fuchsia-400/10 blur-2xl"/><div className="relative flex items-center gap-3"><div className="flex size-14 items-center justify-center rounded-2xl border border-white/10 bg-white/10"><Headphones className="size-8 text-violet-200"/></div><div><p className="text-xs font-semibold uppercase tracking-[.2em] text-violet-200">YS FM 107.1</p><h1 className="text-3xl font-black tracking-tight">Podcasts</h1><p className="text-xs text-violet-100/70">Filipino radio drama, love stories, horror and talk shows.</p></div></div></header>
  
 <div className="relative"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search shows and stories..." className="w-full rounded-2xl border border-violet-200/15 bg-gradient-to-b from-zinc-900 to-zinc-950 py-3.5 pl-10 pr-3 shadow-[inset_0_2px_7px_rgba(0,0,0,.45),0_8px_20px_rgba(0,0,0,.24)]"/></div>
  <div className="flex gap-2 overflow-x-auto pb-1">{['All','Drama & Love','Horror','News','Talk & Comedy'].map(category=><button key={category} onClick={()=>setCategoryFilter(category)} className={"shrink-0 rounded-full border px-4 py-2 text-xs font-bold transition "+(categoryFilter===category?"border-violet-300/50 bg-violet-300/20 text-violet-100":"border-white/10 bg-white/5 text-zinc-300")}>{category}</button>)}</div>
  <section className="space-y-3"><div className="flex items-center justify-between"><div><h2 className="text-lg font-bold tracking-tight">Discover Pinoy Podcasts</h2><p className="mt-0.5 text-xs text-muted-foreground">Choose a show to explore its latest episodes</p></div><span className="rounded-full border border-violet-300/20 bg-violet-300/10 px-3 py-1 text-xs font-bold text-violet-100">{filtered.length} shows</span></div>{filtered.map(show=><article key={show.id} className={"group overflow-hidden rounded-[1.65rem] border bg-[linear-gradient(145deg,rgba(39,30,68,.9),rgba(10,13,25,.98))] shadow-[0_12px_30px_rgba(0,0,0,.32),inset_0_1px_0_rgba(255,255,255,.08)] transition-all duration-200 "+(selected===show.id?"border-fuchsia-300/50 ring-1 ring-fuchsia-300/15 shadow-[0_16px_34px_rgba(112,60,190,.18)]":"border-violet-200/10 hover:border-violet-300/35 hover:-translate-y-0.5")}><button onClick={()=>setSelected(show.id)} className={'flex w-full items-center gap-3 p-4 text-left transition-colors '+(selected===show.id?'bg-fuchsia-300/[0.06]':'hover:bg-white/[0.025]')}><div className="flex size-[4.25rem] shrink-0 items-center justify-center overflow-hidden rounded-[1.2rem] border border-white/10 bg-gradient-to-br from-violet-400/30 via-fuchsia-500/15 to-indigo-950 text-violet-100 shadow-[inset_0_2px_8px_rgba(255,255,255,.12),0_8px_18px_rgba(0,0,0,.3)]">{artwork[show.id]?<img src={artwork[show.id]} alt={show.name+' podcast artwork'} loading={selected===show.id?"eager":"lazy"} decoding="async" className="size-full object-cover" onError={()=>setArtwork(prev=>{const next={...prev};delete next[show.id];return next})}/>:<Podcast className="size-7"/>}</div><div className="min-w-0 flex-1"><p className="line-clamp-2 text-sm font-extrabold leading-snug tracking-tight">{show.name}</p><p className="mt-1 truncate text-[11px] text-zinc-400">{show.network}</p><span className="mt-2 inline-flex rounded-full border border-violet-200/15 bg-violet-300/[0.08] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-violet-200">{show.category}</span></div><span className="rounded-full border border-violet-300/20 bg-violet-300/10 px-3 py-1 text-[10px] font-bold text-violet-100">{selected===show.id?'OPEN':'VIEW'}</span></button>
   {selected===show.id&&<div className="border-t border-white/10 p-3">{show.officialUrl&&episodes.length===0&&!loading&&<p className="mb-3 rounded-xl border border-amber-300/20 bg-amber-300/5 px-3 py-3 text-xs leading-5 text-amber-100">There is no public direct-audio feed for this show yet. No playable episode will be shown unless an official audio source is available.</p>}<div className="mb-3 flex items-center justify-between"><p className="text-sm font-bold">Episodes & archives</p><button onClick={favorite} aria-label="Favorite show" className="rounded-full border p-2"><Heart className={'size-4 '+(favorites.includes(show.id)?'fill-rose-500 text-rose-500':'')}/></button></div>{loading&&<p className="flex items-center gap-2 py-5 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin"/>Loading episodes…</p>}{error&&<p className="py-3 text-sm text-rose-300">{error}</p>}{audioError&&<p className="mb-2 rounded-xl border border-rose-300/20 bg-rose-300/10 p-3 text-xs text-rose-200">{audioError}</p>}{!loading&&episodes.length===0&&!error&&<p className="py-3 text-sm text-muted-foreground">No episodes are currently available in this feed.</p>}<div className="space-y-2">{episodes.map((ep,i)=><div key={ep.audioUrl+i} className="rounded-xl bg-muted/50 p-3"><div className="flex items-center gap-3"><button onClick={()=>play(ep)} aria-label="Play episode" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">{current?.audioUrl===ep.audioUrl&&playing?<Pause className="size-4"/>:<Play className="size-4"/>}</button><span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{ep.title}</span><span className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><Clock3 className="size-3"/><span>Released {prettyDate(ep.published)}</span>{ep.duration?' · '+ep.duration:''}</span></span><div className="relative flex shrink-0 items-center gap-1"><button onClick={()=>{const status=downloadState[ep.audioUrl]?.status;if(status==='paused'||status==='error'||!status)void downloadEpisode(ep);else if(status==='downloading')pauseDownload(ep.audioUrl)}} aria-label="Download podcast episode" className="relative flex size-11 items-center justify-center rounded-full border border-violet-300/25 bg-zinc-950/70 text-violet-100 shadow-lg">{downloadState[ep.audioUrl]?.status==='done'?<CheckCircle2 className="size-5 text-white"/>:downloadState[ep.audioUrl]?.status==='downloading'||downloadState[ep.audioUrl]?.status==='paused'?<><svg viewBox="0 0 36 36" className="absolute inset-0 size-full -rotate-90"><circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,.15)" strokeWidth="2.5"/><circle cx="18" cy="18" r="15" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeDasharray={94.2} strokeDashoffset={94.2*(1-(downloadState[ep.audioUrl]?.percent||0)/100)}/></svg>{downloadState[ep.audioUrl]?.status==='downloading'?<Pause className="size-4"/>:<Play className="size-4"/>}</>:<Download className="size-5"/>}</button><button onClick={()=>setDownloadMenu(downloadMenu===ep.audioUrl?null:ep.audioUrl)} aria-label="More download options" className="flex size-9 items-center justify-center rounded-xl border border-white/10 text-zinc-300"><MoreVertical className="size-5"/></button>{downloadMenu===ep.audioUrl&&<div className="absolute right-0 top-12 z-20 min-w-40 rounded-xl border border-white/15 bg-zinc-950 p-1.5 shadow-2xl">{downloadState[ep.audioUrl]?.status==='downloading'&&<button onClick={()=>pauseDownload(ep.audioUrl)} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs"><Pause className="size-4"/> Pause download</button>}{downloadState[ep.audioUrl]?.status==='paused'&&<button onClick={()=>void downloadEpisode(ep)} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs"><Play className="size-4"/> Resume download</button>}{downloadState[ep.audioUrl]?.status==='done'&&<button onClick={()=>void deleteDownloaded(ep.audioUrl)} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-rose-300"><Trash2 className="size-4"/> Delete download</button>}{downloadState[ep.audioUrl]?.status!=='done'&&<button onClick={()=>cancelDownload(ep.audioUrl)} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-rose-300"><Trash2 className="size-4"/> Cancel download</button>}</div>}</div></div>{downloadState[ep.audioUrl]?.status==='downloading'&&<div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">{downloadState[ep.audioUrl].total?<div className="h-full rounded-full bg-violet-400 transition-all" style={{width:downloadState[ep.audioUrl].percent+'%'}}/>:<div className="h-full w-1/3 animate-pulse rounded-full bg-violet-400"/>}</div>}{downloadState[ep.audioUrl]?.status==='done'&&<p className="mt-1 text-[10px] font-semibold text-emerald-400">✓ Downloaded · Available offline</p>}{downloadState[ep.audioUrl]?.status==='error'&&<p className="mt-1 text-[10px] text-rose-300">{downloadState[ep.audioUrl]?.message||'Download failed · Tap to retry'}</p>}</div>)}</div>{hasMore&&<button onClick={loadOlder} disabled={loadingMore} className="mt-3 w-full rounded-xl border border-violet-300/30 px-3 py-3 text-sm font-bold">{loadingMore?"Loading older episodes…":"Load older episodes"}</button>}</div>}
  </article>)}</section>


 </main>
}
