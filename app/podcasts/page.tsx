'use client'

import {useEffect,useMemo,useRef,useState} from 'react'
import {ArrowLeft,Headphones,Play,Pause,Radio,Search,Loader2,Heart,Clock3,Podcast,Download,CheckCircle2,Repeat} from 'lucide-react'
import Link from 'next/link'

type Episode={title:string;audioUrl:string;published?:string;duration?:string;description?:string}
type Show={id:string;name:string;network:string;category:string;kind:'audio';officialUrl?:string}
const shows:Show[]=[
 {id:'ka-istorya',name:'Ka Istorya Horror',network:'Produced by Papa Dudut',category:'Tagalog Horror Stories',kind:'audio'},
 {id:'kwentong-bayan',name:'Kwentong Bayan: Pinoy Horror Podcast',network:'JD San Juan · TAGM',category:'Pinoy Folklore & Horror',kind:'audio'},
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
 {id:'paano-ba-to',name:'Paano Ba ’To: The Podcast',network:'Bianca Gonzalez',category:'Interviews & Relationships',kind:'audio'},
 {id:'tambalan-podcast',name:'Tambalan Podcast',network:'Nicole Hyala & Titan Gelo · The Pod Network',category:'Comedy & Relationships',kind:'audio'},
 {id:'machong-chismisan',name:'Machong Chismisan',network:'The Pod Network',category:'Comedy & Pop Culture',kind:'audio'},
 {id:'pi-podcast',name:'The P.I. Podcast',network:'PI_PODCASTPH',category:'Philippine News & Culture',kind:'audio'},
 {id:'linya-linya',name:'The Linya-Linya Show',network:'Linya-Linya · The Pod Network',category:'Comedy & Filipino Conversations',kind:'audio'},
 {id:'kwentuhan-sessions',name:'Kwentuhan Sessions',network:'Chichi',category:'Filipino Stories & Conversations',kind:'audio'},
 {id:'kwentujuan',name:'KwentuJuan',network:'James Caraan · TAGM & Storya Creatives',category:'Real-Life Filipino Stories & Kwentuhan',kind:'audio'},
 {id:'podkapoy',name:'Podkapoy',network:'Steph Degamo',category:'Filipino Society & Culture',kind:'audio'},
 {id:'ang-ninuno',name:'Ang Ninuno: Pinoy Horror Podcast',network:'JD San Juan · TAGM',category:'Filipino Folklore & Horror',kind:'audio'},
 {id:'panaghoy',name:'Panaghoy: Mga Kwentong Kababalaghang Nakaukit sa Kasaysayan',network:'PodHub',category:'Tagalog Horror & Historical Fiction',kind:'audio'},
 {id:'kilabot',name:'Kilabot: Pinoy Horror Stories',network:'Kuya Totoy',category:'Pinoy Horror Stories',kind:'audio'}
]
const activeDownloadControllers=new Map<string,AbortController>()
const cancelledDownloadIds=new Set<string>()
if(typeof window!=='undefined')window.addEventListener('ysfm-cancel-podcast-download',(event)=>{const id=(event as CustomEvent<string>).detail;if(!id)return;cancelledDownloadIds.add(id);activeDownloadControllers.get(id)?.abort();activeDownloadControllers.delete(id)})
const prettyDate=(v?:string)=>{if(!v)return 'Release time unavailable';const d=new Date(v);if(Number.isNaN(d.getTime()))return v;return new Intl.DateTimeFormat('en-PH',{timeZone:'Asia/Manila',year:'numeric',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',hour12:true}).format(d)+' PHT'}
export default function PodcastsPage(){
 const [selected,setSelected]=useState('papa-dudut')
 const [search,setSearch]=useState('')
 const [searchHistory,setSearchHistory]=useState<string[]>([])
 const [episodes,setEpisodes]=useState<Episode[]>([])
 const [hasMore,setHasMore]=useState(false)
 const [loadingMore,setLoadingMore]=useState(false)
 const [loading,setLoading]=useState(false)
 const [error,setError]=useState('')
 const [current,setCurrent]=useState<Episode|null>(null)
 const [playing,setPlaying]=useState(false)
 const [playbackSpeed,setPlaybackSpeed]=useState(1)
 const [repeatEpisode,setRepeatEpisode]=useState(false)
 const [favorites,setFavorites]=useState<string[]>([])
 const [artwork,setArtwork]=useState<Record<string,string>>({})
 const [audioError,setAudioError]=useState('')
 const [networkOnline,setNetworkOnline]=useState(true)
 const [downloadState,setDownloadState]=useState<Record<string,{percent:number;status:'downloading'|'done'|'error';received?:number;total?:number;message?:string}>>({})
 const audio=useRef<HTMLAudioElement|null>(null)
 const currentRef=useRef<Episode|null>(null)
 const episodesRef=useRef<Episode[]>([])
 useEffect(()=>{try{setPlaybackSpeed(Number(localStorage.getItem('ysfm-podcast-speed-v1')||1));setRepeatEpisode(localStorage.getItem('ysfm-podcast-repeat-v1')==='true')}catch{}},[])
 useEffect(()=>{if(audio.current){audio.current.playbackRate=playbackSpeed;audio.current.loop=repeatEpisode}try{localStorage.setItem('ysfm-podcast-speed-v1',String(playbackSpeed));localStorage.setItem('ysfm-podcast-repeat-v1',String(repeatEpisode))}catch{}},[playbackSpeed,repeatEpisode])
 useEffect(()=>{const el=document.getElementById('ysfm-podcast-audio') as HTMLAudioElement|null;if(!el)return;audio.current=el;const onTime=()=>{const ep=currentRef.current;try{const prefs=JSON.parse(localStorage.getItem('ysfm-settings-v1')||'{}');if(prefs.podcastAutoResume!==false&&ep){const map=JSON.parse(localStorage.getItem('ysfm-podcast-resume-v1')||'{}');map[ep.audioUrl]=el.currentTime;localStorage.setItem('ysfm-podcast-resume-v1',JSON.stringify(map))}}catch{}};const onMeta=()=>{const ep=currentRef.current;try{const prefs=JSON.parse(localStorage.getItem('ysfm-settings-v1')||'{}');const map=JSON.parse(localStorage.getItem('ysfm-podcast-resume-v1')||'{}');const point=prefs.podcastAutoResume===false?0:Number(map[ep?.audioUrl||'']||0);if(point>5&&Number.isFinite(el.duration)&&point<el.duration-5)el.currentTime=point}catch{}};const onPlay=()=>setPlaying(true);const onPause=()=>setPlaying(false);const onEnded=()=>setPlaying(false);const onError=()=>{setPlaying(false);setAudioError("The publisher's audio file could not be accessed. Try another episode.")};el.addEventListener('timeupdate',onTime);el.addEventListener('loadedmetadata',onMeta);el.addEventListener('play',onPlay);el.addEventListener('pause',onPause);el.addEventListener('ended',onEnded);el.addEventListener('error',onError);return()=>{el.removeEventListener('timeupdate',onTime);el.removeEventListener('loadedmetadata',onMeta);el.removeEventListener('play',onPlay);el.removeEventListener('pause',onPause);el.removeEventListener('ended',onEnded);el.removeEventListener('error',onError)}},[])
 const active=shows.find(s=>s.id===selected)!
 const filtered=useMemo(()=>shows.filter(s=>(s.name+' '+s.network+' '+s.category).toLowerCase().includes(search.toLowerCase())),[search])
 useEffect(()=>{const online=()=>setNetworkOnline(true);const offline=()=>setNetworkOnline(false);setNetworkOnline(navigator.onLine);window.addEventListener('online',online);window.addEventListener('offline',offline);return()=>{window.removeEventListener('online',online);window.removeEventListener('offline',offline)}},[])
 useEffect(()=>{try{setFavorites(JSON.parse(localStorage.getItem('ysfm-podcast-favorites')||'[]'));setSearchHistory(JSON.parse(localStorage.getItem('ysfm-podcast-search-history-v1')||'[]'))}catch{};if(typeof indexedDB!=='undefined'){const req=indexedDB.open('ysfm-podcast-downloads',1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('episodes'))req.result.createObjectStore('episodes',{keyPath:'id'})};req.onsuccess=()=>{const db=req.result;const get=db.transaction('episodes','readonly').objectStore('episodes').getAll();get.onsuccess=()=>{const saved=get.result||[];setDownloadState(prev=>({...prev,...Object.fromEntries(saved.map((x:{id:string})=>[x.id,{percent:100,status:'done' as const}]))}));db.close()};get.onerror=()=>db.close()}}},[])
 useEffect(()=>{let cancelled=false;try{const cached=JSON.parse(localStorage.getItem('ysfm-podcast-artwork-v1')||'{}');if(cached&&typeof cached==='object')setArtwork(cached)}catch{};fetch('/api/podcasts/catalog',{cache:'force-cache'}).then(r=>r.ok?r.json():null).then(d=>{if(!cancelled&&d?.artwork){setArtwork(prev=>{const next={...d.artwork,...prev};try{localStorage.setItem('ysfm-podcast-artwork-v1',JSON.stringify(next))}catch{};return next})}}).catch(()=>{});return()=>{cancelled=true}},[])
 useEffect(()=>{setEpisodes([]);episodesRef.current=[];let cancelled=false;setLoading(true);setError('');fetch('/api/podcasts?show='+encodeURIComponent(active.id),{cache:'no-store'}).then(r=>{if(!r.ok)throw new Error('Episodes are temporarily unavailable.');return r.json()}).then(d=>{if(!cancelled){setEpisodes(d.episodes||[]);episodesRef.current=d.episodes||[];try{localStorage.setItem('ysfm-podcast-queue-v1',JSON.stringify((d.episodes||[]).map((x:Episode)=>({audioUrl:x.audioUrl,title:x.title,published:x.published,duration:x.duration}))))}catch{};setHasMore((d.episodes||[]).length===150);if(d.image)setArtwork(prev=>({...prev,[active.id]:d.image}))} }).catch(e=>{if(!cancelled)setError(e.message||'Unable to load episodes.')}).finally(()=>{if(!cancelled)setLoading(false)});return()=>{cancelled=true}},[selected])
 const loadOlder=()=>{if(loadingMore||!hasMore)return;setLoadingMore(true);fetch('/api/podcasts?show='+encodeURIComponent(active.id)+'&offset='+episodes.length,{cache:'no-store'}).then(r=>r.json()).then(d=>{const next=d.episodes||[];setEpisodes(prev=>{const merged=[...prev,...next];episodesRef.current=merged;try{localStorage.setItem('ysfm-podcast-queue-v1',JSON.stringify(merged.map(x=>({audioUrl:x.audioUrl,title:x.title,published:x.published,duration:x.duration}))))}catch{};return merged});setHasMore(next.length===150)}).catch(()=>setError('Unable to load older episodes right now.')).finally(()=>setLoadingMore(false))}
 const syncDownloadProgress=(key:string,item:{id:string;title:string;show:string;showId:string;artworkUrl:string;percent:number;received:number;total:number;status:'downloading';startedAt?:number;waitingForNetwork?:boolean}|null)=>{try{const map=JSON.parse(localStorage.getItem('ysfm-podcast-download-progress-v1')||'{}');if(item)map[key]=item;else delete map[key];localStorage.setItem('ysfm-podcast-download-progress-v1',JSON.stringify(map));window.dispatchEvent(new Event('ysfm-podcast-download-progress'))}catch{}}
 const downloadEpisode=async(ep:Episode):Promise<boolean>=>{
  if(downloadState[ep.audioUrl]?.status==='downloading'||downloadState[ep.audioUrl]?.status==='done')return false
  cancelledDownloadIds.delete(ep.audioUrl)
  setAudioError('')
  setDownloadState(prev=>({...prev,[ep.audioUrl]:{percent:0,status:'downloading'}}))
  let lastProgressAt=0
  const startedAt=Date.now()
  syncDownloadProgress(ep.audioUrl,{id:ep.audioUrl,title:ep.title,show:active.name,showId:active.id,artworkUrl:artwork[active.id]||'',percent:0,received:0,total:0,status:'downloading',startedAt})
  const fasterMode=(()=>{try{return JSON.parse(localStorage.getItem('ysfm-settings-v1')||'{}').fasterPodcastDownloads===true}catch{return false}})()
  const attempts=fasterMode?20:20
  try{
   let saved=false
   let lastError:unknown
   for(let attempt=0;attempt<attempts&&!saved&&!cancelledDownloadIds.has(ep.audioUrl);attempt++){
    try{
     while(!navigator.onLine&&!cancelledDownloads.current.has(ep.audioUrl)){syncDownloadProgress(ep.audioUrl,{id:ep.audioUrl,title:ep.title,show:active.name,showId:active.id,artworkUrl:artwork[active.id]||'',percent:0,received:0,total:0,status:'downloading',startedAt,waitingForNetwork:true} as any);await new Promise<void>(resolve=>{const online=()=>{window.removeEventListener('ysfm-cancel-podcast-download',cancel);resolve()};const cancel=(event:Event)=>{if((event as CustomEvent<string>).detail!==ep.audioUrl)return;window.removeEventListener('online',online);window.removeEventListener('ysfm-cancel-podcast-download',cancel);resolve()};window.addEventListener('online',online,{once:true});window.addEventListener('ysfm-cancel-podcast-download',cancel)})}
     if(cancelledDownloads.current.has(ep.audioUrl))return false
     const controller=new AbortController();activeDownloadControllers.set(ep.audioUrl,controller);const timeout=window.setTimeout(()=>controller.abort(),300000);const response=await fetch('/api/podcasts/download?url='+encodeURIComponent(ep.audioUrl),{cache:'no-store',signal:controller.signal})
     if(!response.ok||!response.body){let message='This episode is not available for download.';try{const data=await response.json();if(data.error)message=data.error}catch{};throw new Error(message)}
     const total=Number(response.headers.get('content-length')||0)
     const reader=response.body.getReader()
     let received=0
     const chunks:BlobPart[]=[]
     while(true){
      const {done,value}=await reader.read()
      if(done)break
      chunks.push(value)
      received+=value.byteLength
      const percent=total?Math.min(99,Math.floor(received/total*100)):0
      setDownloadState(prev=>({...prev,[ep.audioUrl]:{percent,status:'downloading',received,total}}))
      if(Date.now()-lastProgressAt>350||received===total){syncDownloadProgress(ep.audioUrl,{id:ep.audioUrl,title:ep.title,show:active.name,showId:active.id,artworkUrl:artwork[active.id]||'',percent,received,total,status:'downloading',startedAt});lastProgressAt=Date.now()}
     }
     window.clearTimeout(timeout);if(activeDownloadControllers.get(ep.audioUrl)===controller)downloadControllers.current.delete(ep.audioUrl)
     const blob=new Blob(chunks,{type:response.headers.get('content-type')||'audio/mpeg'})
     if(!blob.size)throw new Error('The downloaded audio file is empty.')
     try{await navigator.storage?.persist?.()}catch{}
     try{const estimate=await navigator.storage?.estimate?.();if(estimate?.quota&&estimate.usage!==undefined&&estimate.quota-estimate.usage<blob.size*1.05)throw new Error('Not enough free device storage. Delete unused downloads and try again.')}catch(e){if(e instanceof Error&&e.message.includes('Not enough free'))throw e}
     await new Promise<void>((resolve,reject)=>{
      const req=indexedDB.open('ysfm-podcast-downloads',1)
      req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('episodes'))req.result.createObjectStore('episodes',{keyPath:'id'})}
      req.onerror=()=>reject(req.error||new Error('Could not open offline storage.'))
      req.onsuccess=()=>{
       const db=req.result
       let tx:IDBTransaction
       try{tx=db.transaction('episodes','readwrite');tx.objectStore('episodes').put({id:ep.audioUrl,title:ep.title,show:active.name,showId:active.id,artworkUrl:artwork[active.id]||'',published:ep.published,duration:ep.duration,type:blob.type,blob,savedAt:Date.now()})}
       catch(error){db.close();reject(error);return}
       tx.oncomplete=()=>{try{const limit=Number(JSON.parse(localStorage.getItem('ysfm-settings-v1')||'{}').podcastCacheLimit||3);const trim=db.transaction('episodes','readwrite');const store=trim.objectStore('episodes');const all=store.getAll();all.onsuccess=()=>{const saved=(all.result||[]).sort((a:{savedAt:number},b:{savedAt:number})=>b.savedAt-a.savedAt);saved.slice(limit).forEach((item:{id:string})=>store.delete(item.id))};trim.oncomplete=()=>{db.close();resolve()};trim.onerror=()=>{db.close();resolve()}}catch{db.close();resolve()}}
       tx.onerror=()=>{db.close();reject(tx.error||new Error('Could not save the episode to offline storage.'))}
       tx.onabort=()=>{db.close();reject(tx.error||new Error('Offline storage was interrupted.'))}
      }
     })
     saved=true
     syncDownloadProgress(ep.audioUrl,null)
     setDownloadState(prev=>({...prev,[ep.audioUrl]:{percent:100,status:'done'}}))
    }catch(error){downloadControllers.current.get(ep.audioUrl)?.abort();downloadControllers.current.delete(ep.audioUrl);if((error as Error)?.name==='AbortError'||cancelledDownloads.current.has(ep.audioUrl)){syncDownloadProgress(ep.audioUrl,null);setDownloadState(prev=>{const next={...prev};delete next[ep.audioUrl];return next});return false}lastError=error;if(attempt+1<attempts){if(!navigator.onLine){await new Promise<void>(resolve=>{const online=()=>{window.removeEventListener('online',online);resolve()};window.addEventListener('online',online,{once:true})})}else{await new Promise(resolve=>setTimeout(resolve,Math.min(30000,5000*(attempt+1))))}}if(attempt+1<attempts)setDownloadState(prev=>({...prev,[ep.audioUrl]:{percent:0,status:'downloading'}}))}
   }
   if(cancelledDownloads.current.has(ep.audioUrl))return false
   if(!saved)throw lastError instanceof Error?lastError:new Error('Download failed. Please try again.')
   return true
  }catch(e){
   if((e as Error)?.name==='AbortError'||cancelledDownloads.current.has(ep.audioUrl)){syncDownloadProgress(ep.audioUrl,null);setDownloadState(prev=>{const next={...prev};delete next[ep.audioUrl];return next});return false}
   syncDownloadProgress(ep.audioUrl,null)
   setDownloadState(prev=>({...prev,[ep.audioUrl]:{percent:0,status:'error',message:e instanceof Error?e.message:'Download failed. Check your connection and try again.'}}))
   setAudioError(e instanceof Error?e.message:'Download failed. Check your device storage or connection.')
   return false
  }
 }

 useEffect(()=>{if(!episodes.length)return;let cancelled=false;const prefs=(()=>{try{return JSON.parse(localStorage.getItem('ysfm-settings-v1')||'{}')}catch{return {}}})();if(prefs.podcastAutoDownload!==true||!networkOnline)return;const episode=episodes[0];if(downloadState[episode.audioUrl]?.status==='done'||downloadState[episode.audioUrl]?.status==='downloading')return;let done:string[]=[];try{done=JSON.parse(localStorage.getItem('ysfm-podcast-auto-downloaded-v1')||'[]')}catch{};if(done.includes(episode.audioUrl))return;const request=indexedDB.open('ysfm-podcast-downloads',1);request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains('episodes'))request.result.createObjectStore('episodes',{keyPath:'id'})};request.onsuccess=()=>{const db=request.result;const get=db.transaction('episodes','readonly').objectStore('episodes').get(episode.audioUrl);get.onsuccess=()=>{const exists=!!get.result;db.close();if(cancelled||exists)return;done=[...done,episode.audioUrl].slice(-300);try{localStorage.setItem('ysfm-podcast-auto-downloaded-v1',JSON.stringify(done))}catch{};void downloadEpisode(episode).then(success=>{if(!success){const current=(()=>{try{return JSON.parse(localStorage.getItem('ysfm-podcast-auto-downloaded-v1')||'[]')}catch{return []}})();localStorage.setItem('ysfm-podcast-auto-downloaded-v1',JSON.stringify(current.filter((url:string)=>url!==episode.audioUrl)))}})};get.onerror=()=>db.close()};return()=>{cancelled=true}},[episodes,selected,networkOnline])
 const play=(ep:Episode)=>{const el=audio.current;if(!el)return;currentRef.current=ep;try{localStorage.setItem('ysfm-podcast-current-v1',JSON.stringify({audioUrl:ep.audioUrl,title:ep.title,published:ep.published,duration:ep.duration,showName:active.name,showId:active.id,artworkUrl:artwork[active.id]||'',offline:false}))}catch{};window.dispatchEvent(new Event('ysfm-podcast-playback'));setCurrent(ep);setAudioError('');el.pause();el.src='/api/podcasts/download?play=1&url='+encodeURIComponent(ep.audioUrl);el.load();const start=()=>{void el.play().then(()=>setPlaying(true)).catch(()=>{setPlaying(false);setAudioError('Playback could not start. Check your connection or try another episode.')})};if(el.readyState>=2)start();else{const onReady=()=>{el.removeEventListener('canplay',onReady);start()};el.addEventListener('canplay',onReady,{once:true});el.addEventListener('error',()=>{el.removeEventListener('canplay',onReady);setPlaying(false);setAudioError('The publisher did not provide a playable audio stream. Try another episode.')},{once:true})}}
 const toggle=()=>{const el=audio.current;if(!el)return;if(el.paused){void el.play().then(()=>setPlaying(true)).catch(()=>setError('Playback is unavailable right now.'))}else{el.pause();setPlaying(false)}}
 const favorite=()=>{const next=favorites.includes(active.id)?favorites.filter(x=>x!==active.id):[...favorites,active.id];setFavorites(next);localStorage.setItem('ysfm-podcast-favorites',JSON.stringify(next))}
 return <main className="mx-auto min-h-screen max-w-3xl space-y-5 px-4 pb-56 pt-5">
  <div className="flex items-center justify-between"><Link href="/" className="inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm"><ArrowLeft className="size-4"/> Back</Link><Link href="/downloads" className="inline-flex items-center gap-2 rounded-xl border border-emerald-300/20 bg-emerald-300/10 px-3 py-2 text-xs font-bold text-emerald-200"><Download className="size-4"/> Downloads</Link></div>
  <header className="relative overflow-hidden rounded-[2rem] border border-violet-300/20 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-fuchsia-700/30 via-indigo-950 to-zinc-950 p-6 shadow-2xl"><div className="absolute -right-8 -top-10 size-44 rounded-full bg-fuchsia-400/10 blur-2xl"/><div className="relative flex items-center gap-3"><div className="flex size-14 items-center justify-center rounded-2xl border border-white/10 bg-white/10"><Headphones className="size-8 text-violet-200"/></div><div><p className="text-xs font-semibold uppercase tracking-[.2em] text-violet-200">YS FM 107.1</p><h1 className="text-3xl font-black tracking-tight">Podcasts</h1><p className="text-xs text-violet-100/70">Podcasts, stories and talk shows on demand.</p></div></div></header>
  
 <div className="space-y-2"><div className="relative"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"/><input value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&search.trim()){const value=search.trim();setSearchHistory(prev=>{const next=[value,...prev.filter(x=>x.toLowerCase()!==value.toLowerCase())].slice(0,8);try{localStorage.setItem('ysfm-podcast-search-history-v1',JSON.stringify(next))}catch{};return next})}}} placeholder="Search shows and stories..." className="w-full rounded-xl border bg-background py-3 pl-10 pr-3"/></div>{searchHistory.length>0&&<div className="rounded-xl border border-white/10 bg-black/10 p-3"><div className="mb-2 flex items-center justify-between"><p className="text-xs font-bold text-muted-foreground">Recent podcast searches</p><button onClick={()=>{setSearchHistory([]);localStorage.removeItem('ysfm-podcast-search-history-v1')}} className="text-xs font-semibold text-violet-200">Clear history</button></div><div className="flex flex-wrap gap-2">{searchHistory.map((term,i)=><button key={term+i} onClick={()=>setSearch(term)} className="max-w-full truncate rounded-full border border-violet-300/20 bg-violet-300/10 px-3 py-1.5 text-xs">{term}</button>)}</div></div>}</div>
  <section className="space-y-3 rounded-3xl border border-fuchsia-300/15 bg-gradient-to-r from-fuchsia-950/40 via-indigo-950/40 to-zinc-950 p-4 shadow-xl"><div><p className="text-[10px] font-black uppercase tracking-[.24em] text-fuchsia-200">Listen & imagine</p><h2 className="mt-1 text-xl font-black">Podcast Stories</h2><p className="text-xs text-zinc-400">Horror, romance, real-life stories and radio drama.</p></div><div className="grid grid-cols-2 gap-3">{shows.filter(show=>/horror|story|drama|romance|folklore|love|real-life|kwentuhan/i.test(show.category+' '+show.name)).slice(0,12).map(show=><button key={'story-'+show.id} onClick={()=>{setSelected(show.id);window.scrollTo({top:document.body.scrollHeight,behavior:'smooth'})}} className="overflow-hidden rounded-2xl border border-white/10 bg-black/30 text-left shadow-[0_4px_0_rgba(0,0,0,.35)] transition active:translate-y-0.5 active:shadow-none"><div className="aspect-[16/9] bg-gradient-to-br from-fuchsia-900 to-indigo-950">{artwork[show.id]?<img src={artwork[show.id]} alt={show.name+" artwork"} className="size-full object-cover" loading="eager" decoding="async" fetchPriority="high"/>:<div className="flex size-full items-center justify-center text-fuchsia-200"><Podcast className="size-10"/></div>}</div><div className="p-3"><p className="line-clamp-1 text-sm font-bold">{show.name}</p><p className="mt-1 line-clamp-1 text-[10px] text-zinc-400">{show.category}</p></div></button>)}</div></section>
  <section className="space-y-3"><div className="flex items-center justify-between"><h2 className="text-lg font-bold">Discover shows</h2><span className="text-xs text-muted-foreground">{filtered.length} shows</span></div>{filtered.map(show=><article key={show.id} className="overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-card to-violet-950/10 shadow-lg transition hover:border-violet-300/30"><button onClick={()=>setSelected(show.id)} className={'flex w-full items-center gap-3 p-4 text-left '+(selected===show.id?'bg-primary/5':'')}><div className="size-16 shrink-0 overflow-hidden rounded-2xl bg-gradient-to-br from-violet-500/25 to-fuchsia-500/10 shadow-inner">{artwork[show.id]?<img src={artwork[show.id]} alt={show.name+" podcast artwork"} loading="lazy" decoding="async" className="size-full object-cover"/>:<div className="flex size-full items-center justify-center text-violet-200"><Podcast className="size-8"/></div>}</div><div className="min-w-0 flex-1"><p className="font-bold">{show.name}</p><p className="mt-1 truncate text-xs text-muted-foreground">{show.network} · {show.category}</p></div><span className="rounded-full border border-violet-300/20 bg-violet-300/10 px-3 py-1 text-[10px] font-bold text-violet-100">{selected===show.id?'NOW SELECTED':'OPEN SHOW'}</span></button>
   {selected===show.id&&<div className="border-t border-white/10 p-3">{show.officialUrl&&episodes.length===0&&!loading&&<p className="mb-3 rounded-xl border border-amber-300/20 bg-amber-300/5 px-3 py-3 text-xs leading-5 text-amber-100">There is no public direct-audio feed for this show yet. No playable episode will be shown unless an official audio source is available.</p>}<div className="mb-3 flex items-center justify-between gap-2"><p className="text-sm font-bold">Episodes & archives</p><div className="flex items-center gap-2"><button onClick={()=>{void Promise.all(episodes.map(ep=>downloadEpisode(ep)))}} disabled={episodes.length===0} className="rounded-xl border border-violet-300/30 bg-violet-300/10 px-3 py-2 text-[11px] font-bold text-violet-100 shadow-[0_3px_0_rgba(139,92,246,.25)] active:translate-y-0.5 active:shadow-none disabled:opacity-40"><Download className="mr-1 inline size-3"/>Download All</button><button onClick={favorite} aria-label="Favorite show" className="rounded-xl border border-white/15 bg-white/5 p-2 shadow-[0_3px_0_rgba(255,255,255,.08)] active:translate-y-0.5 active:shadow-none"><Heart className={'size-4 '+(favorites.includes(show.id)?'fill-rose-500 text-rose-500':'')}/></button></div></div>{loading&&<p className="flex items-center gap-2 py-5 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin"/>Loading episodes…</p>}{error&&<p className="py-3 text-sm text-rose-300">{error}</p>}{audioError&&<p className="mb-2 rounded-xl border border-rose-300/20 bg-rose-300/10 p-3 text-xs text-rose-200">{audioError}</p>}{!loading&&episodes.length===0&&!error&&<p className="py-3 text-sm text-muted-foreground">No episodes are currently available in this feed.</p>}<div className="space-y-2">{episodes.map((ep,i)=><div key={ep.audioUrl+i} className="rounded-xl bg-muted/50 p-3"><div className="flex items-center gap-3"><button onClick={()=>play(ep)} aria-label="Play episode" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">{current?.audioUrl===ep.audioUrl&&playing?<Pause className="size-4"/>:<Play className="size-4"/>}</button><span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{ep.title}</span><span className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><Clock3 className="size-3"/><span>Released {prettyDate(ep.published)}</span>{ep.duration?' · '+ep.duration:''}</span></span><button onClick={()=>downloadEpisode(ep)} disabled={downloadState[ep.audioUrl]?.status==='downloading'||downloadState[ep.audioUrl]?.status==='done'} aria-label="Download episode" className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-violet-300/20 text-violet-200 disabled:opacity-80">{downloadState[ep.audioUrl]?.status==='done'?<CheckCircle2 className="size-5 text-emerald-400"/>:downloadState[ep.audioUrl]?.status==='downloading'?<span className="text-[10px] font-bold">{downloadState[ep.audioUrl].total?downloadState[ep.audioUrl].percent+'%':((downloadState[ep.audioUrl].received||0)/1048576).toFixed(1)+' MB'}</span>:<Download className="size-5"/>}</button></div>{downloadState[ep.audioUrl]?.status==='downloading'&&<div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">{downloadState[ep.audioUrl].total?<div className="h-full rounded-full bg-violet-400 transition-all" style={{width:downloadState[ep.audioUrl].percent+'%'}}/>:<div className="h-full w-1/3 animate-pulse rounded-full bg-violet-400"/>}</div>}{downloadState[ep.audioUrl]?.status==='done'&&<p className="mt-1 text-[10px] font-semibold text-emerald-400">✓ Downloaded · Available offline</p>}{downloadState[ep.audioUrl]?.status==='error'&&<p className="mt-1 text-[10px] text-rose-300">{downloadState[ep.audioUrl]?.message||'Download failed · Tap to retry'}</p>}</div>)}</div>{hasMore&&<button onClick={loadOlder} disabled={loadingMore} className="mt-3 w-full rounded-xl border border-violet-300/30 px-3 py-3 text-sm font-bold">{loadingMore?"Loading older episodes…":"Load older episodes"}</button>}</div>}
  </article>)}</section>

  
 </main>
}
