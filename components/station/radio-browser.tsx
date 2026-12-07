'use client'

import {useEffect,useMemo,useState} from 'react'
import Link from 'next/link'
import {Heart,Radio,Search,RefreshCw,MapPin,Play,Globe,Loader2} from 'lucide-react'

type Station={stationuuid:string;name:string;url:string;url_resolved?:string;homepage?:string;favicon?:string;country?:string;countrycode?:string;state?:string;tags?:string;language?:string;codec?:string;bitrate?:number;lastcheckok?:number;votes?:number;custom?:boolean;publicStation?:boolean}
const API='https://de1.api.radio-browser.info/json'
const cacheKey='ysfm-radio-favorites-v1'
function readLikes():string[]{try{return JSON.parse(localStorage.getItem(cacheKey)||'[]')}catch{return []}}
function frequency(s:Station){const text=[s.name,s.tags,s.state].filter(Boolean).join(' ');const match=text.match(/\b(\d{2,3}(?:\.\d{1,2})?)\s?(?:MHz|FM)\b/i);return match?match[1]+' FM':'Not listed'}
function logo(s:Station){if(s.favicon)return s.favicon;if(s.homepage){try{return new URL('/favicon.ico',s.homepage).toString()}catch{}}return ''}
function StationLogo({station}:{station:Station}){const [failed,setFailed]=useState(false);const src=logo(station);return <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted">{src&&!failed?<img src={src} alt={station.name+' logo'} loading="lazy" referrerPolicy="no-referrer" onError={()=>setFailed(true)} className="size-full object-contain"/>:<Radio className="size-7 text-muted-foreground"/>}</div>}

export function RadioBrowser(){
 const [query,setQuery]=useState('')
 const [stations,setStations]=useState<Station[]>([])
 const [likes,setLikes]=useState<string[]>([])
 const [loading,setLoading]=useState(true)
 const [error,setError]=useState('')
 const [showFavorites,setShowFavorites]=useState(false)
 const [openingStationId,setOpeningStationId]=useState('')
 const [filters,setFilters]=useState({hideDead:true,safeMode:false,language:'any',lucky:true,shake:false,shakeAction:'next-favorite' as 'next-favorite'|'mute'|'snooze',lowDataThumbnails:false})
 const load=async(term='')=>{
  setLoading(true);setError('')
  try{
   const params=new URLSearchParams({hidebroken:'true',limit:'100',order:'clicktrend',reverse:'true'})
   if(term.trim())params.set('name',term.trim())
   else {params.set('countrycode','PH');params.set('order','votes');params.set('reverse','true')}
   const servers=[API,'https://nl1.api.radio-browser.info/json','https://at1.api.radio-browser.info/json']
   let data:Station[]|null=null
   let lastError:unknown=null
   for(const server of servers){
    try{
     const controller=new AbortController()
     const timeout=window.setTimeout(()=>controller.abort(),9000)
     const response=await fetch(server+'/stations/search?'+params.toString(),{headers:{'Accept':'application/json'},cache:'no-store',signal:controller.signal})
     window.clearTimeout(timeout)
     if(!response.ok)throw new Error('Radio directory returned '+response.status)
     const result=await response.json() as Station[]
     if(!Array.isArray(result))throw new Error('Invalid radio directory response')
     data=result
     break
    }catch(err){lastError=err}
   }
   if(!data)throw lastError||new Error('Radio directory is temporarily unavailable.')
   const valid=data.filter(s=>s.stationuuid&&s.name&&(s.url_resolved||s.url))
   let custom:Station[]=[];try{custom=JSON.parse(localStorage.getItem('ysfm-custom-stations-v1')||'[]')}catch{}
   let publicStations:Station[]=[]
   try{const response=await fetch('https://rmpsxaxchzhxzzkauskl.supabase.co/rest/v1/radio_stations?select=id,name,stream_url,logo_url,cover_url,country,location,genre,frequency,is_published&is_published=eq.true&order=created_at.desc&limit=100',{headers:{apikey:'sb_publishable_mMzXASkcJH02SmqkZE28iw_PObZDv37'},cache:'no-store'});if(response.ok){const rows=await response.json();publicStations=rows.map((x:any)=>({stationuuid:x.id,name:x.name,url:x.stream_url||'',url_resolved:x.stream_url||'',homepage:'',favicon:x.cover_url||x.logo_url||'',country:[x.location,x.country].filter(Boolean).join(', '),tags:x.genre,codec:'Live',custom:true,publicStation:true}))}}catch{}
   const combined=[...publicStations,...custom,...valid]
   setStations(term.trim()?combined.filter(s=>s.name.toLowerCase().includes(term.trim().toLowerCase())||(s.tags||'').toLowerCase().includes(term.trim().toLowerCase())||(s.country||'').toLowerCase().includes(term.trim().toLowerCase())):combined)
   if(!combined.length)setError('Walang station na ibinalik ang radio directory. Subukang i-refresh mamaya.')
  }catch(e){
   let publicStations:Station[]=[]
   try{const response=await fetch('https://rmpsxaxchzhxzzkauskl.supabase.co/rest/v1/radio_stations?select=id,name,stream_url,logo_url,country,location,genre,frequency,is_published&is_published=eq.true&order=created_at.desc&limit=100',{headers:{apikey:'sb_publishable_mMzXASkcJH02SmqkZE28iw_PObZDv37'},cache:'no-store'});if(response.ok){const rows=await response.json();publicStations=rows.map((x:any)=>({stationuuid:x.id,name:x.name,url:x.stream_url||'',url_resolved:x.stream_url||'',homepage:'',favicon:x.logo_url||'',country:[x.location,x.country].filter(Boolean).join(', '),tags:x.genre,codec:'Live',custom:true,publicStation:true}))}}catch{}
   setStations(publicStations)
   setError(publicStations.length?'Showing creator stations. Global radio directory is temporarily unavailable.':(e instanceof Error?e.message:'Unable to load radio stations.'))
  }
  finally{setLoading(false)}
 }
 useEffect(()=>{const status=(event:Event)=>{const detail=(event as CustomEvent).detail as {stationId?:string;status?:string};if(detail?.status==='playing'||detail?.status==='error')setOpeningStationId('')};window.addEventListener('ysfm-directory-station-status',status);return()=>window.removeEventListener('ysfm-directory-station-status',status)},[])
 useEffect(()=>{setLikes(readLikes());const readSettings=()=>{try{const p=JSON.parse(localStorage.getItem('ysfm-settings-v1')||'{}');setFilters({hideDead:p.hideDeadStations!==false,safeMode:p.safeMode===true,language:p.languagePriority||'any',lucky:p.luckyStation!==false,shake:p.shakeToRandom===true,shakeAction:p.shakeAction||'next-favorite',lowDataThumbnails:p.lowDataThumbnails===true})}catch{}};readSettings();void load();window.addEventListener('ysfm-settings-updated',readSettings);return()=>window.removeEventListener('ysfm-settings-updated',readSettings)},[])
 const visible=useMemo(()=>{let list=showFavorites?stations.filter(s=>likes.includes(s.stationuuid)):stations;if(filters.hideDead)list=list.filter(s=>s.lastcheckok!==0);if(filters.safeMode)list=list.filter(s=>!/(adult|explicit|erotic|sex|xxx|18\+)/i.test([s.name,s.tags].join(' ')));if(filters.language!=='any')list=list.filter(s=>{const lang=(s.language||'').toLowerCase();return filters.language==='bisaya'?(lang.includes('cebuano')||lang.includes('bisaya')):lang.includes(filters.language)});return list},[stations,likes,showFavorites,filters])
 useEffect(()=>{if(!filters.shake)return;let last=0;const motion=(event:DeviceMotionEvent)=>{const a=event.accelerationIncludingGravity;if(!a)return;const force=Math.abs(a.x||0)+Math.abs(a.y||0)+Math.abs(a.z||0);if(force<=32||Date.now()-last<=1800)return;last=Date.now();if(filters.shakeAction==='mute'){const muted=localStorage.getItem('ysfm-shake-muted')==='true';localStorage.setItem('ysfm-shake-muted',String(!muted));window.dispatchEvent(new Event('ysfm-shake-mute-updated'));return}if(filters.shakeAction==='snooze'){const until=Number(localStorage.getItem('ysfm-sleep-until')||0);localStorage.setItem('ysfm-sleep-until',String(Math.max(Date.now(),until)+600000));window.dispatchEvent(new Event('ysfm-sleep-updated'));return}const favorites=visible.filter(s=>likes.includes(s.stationuuid));if(favorites.length){const lastId=localStorage.getItem('ysfm-last-favorite-station');const index=favorites.findIndex(s=>s.stationuuid===lastId);const next=favorites[(index+1)%favorites.length];localStorage.setItem('ysfm-last-favorite-station',next.stationuuid);window.dispatchEvent(new CustomEvent('ysfm-play-directory-station',{detail:{name:next.name,url:next.url_resolved||next.url,favicon:next.favicon,country:next.country}}))}else playRandom()};window.addEventListener('devicemotion',motion);return()=>window.removeEventListener('devicemotion',motion)},[filters.lucky,filters.shake,filters.shakeAction,visible,likes])
 const playStation=(s:Station)=>{setOpeningStationId(s.stationuuid);if(s.publicStation){void fetch('https://rmpsxaxchzhxzzkauskl.supabase.co/rest/v1/radio_station_listens',{method:'POST',headers:{apikey:'sb_publishable_mMzXASkcJH02SmqkZE28iw_PObZDv37','Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({station_id:s.stationuuid})}).catch(()=>{})}window.dispatchEvent(new CustomEvent('ysfm-play-directory-station',{detail:{name:s.name,url:s.publicStation?undefined:(s.url_resolved||s.url),favicon:s.favicon,country:s.country,stationId:s.stationuuid,creatorEngine:s.publicStation===true}}))}
 const toggleLike=(id:string)=>{const next=likes.includes(id)?likes.filter(x=>x!==id):[...likes,id];setLikes(next);try{localStorage.setItem(cacheKey,JSON.stringify(next))}catch{}}
 return <section className="mt-6 scroll-mt-6">
  <div className="mb-3 flex justify-end"><Link href="/radio-map" className="inline-flex items-center gap-2 rounded-xl border border-emerald-300/30 bg-emerald-300/10 px-3 py-2 text-xs font-semibold text-emerald-100"><Globe className="size-4"/> Radio Globe</Link></div><form className="mb-4 flex gap-2 rounded-2xl border border-white/10 bg-card p-2 shadow-lg focus-within:border-primary/60 focus-within:ring-2 focus-within:ring-primary/15" onSubmit={e=>{e.preventDefault();setShowFavorites(false);void load(query)}}>
   <div className="relative min-w-0 flex-1"><Search className="absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search radio stations, country or genre…" className="w-full rounded-xl border-0 bg-transparent py-3 pl-11 pr-3 text-sm outline-none ring-0 placeholder:text-muted-foreground focus:ring-0"/></div>
   <button type="submit" className="rounded-xl bg-primary px-5 font-bold text-primary-foreground shadow-md transition hover:brightness-110">Search</button>
  </form>
  <div className="mb-4 flex justify-end"><button type="button" aria-label="Refresh stations" onClick={()=>void load(query)} className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-card px-3 py-2.5 text-xs font-semibold text-muted-foreground shadow-md transition active:scale-95"><span className="flex size-5 items-center justify-center rounded-full bg-primary/10">{loading?<Loader2 className="size-4 animate-spin text-primary"/>:<RefreshCw className="size-4"/>}</span> Refresh stations</button></div>
  <article className="mb-4 flex min-w-0 items-center gap-3 rounded-2xl border bg-card p-3 shadow-md"><button type="button" onClick={()=>{setOpeningStationId('ysfm-main');window.dispatchEvent(new Event('ysfm-play-main-station'))}} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl text-left active:scale-[.99]"><div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted"><img src="/ys-fm-logo.svg" alt="YS FM 107.1" className="size-full object-contain"/></div><div className="min-w-0 flex-1"><h3 className="truncate font-bold">YS FM 107.1</h3><p className="mt-1 flex items-center gap-1 truncate text-xs text-muted-foreground"><MapPin className="size-3 shrink-0"/>Naga City</p><p className="mt-1 truncate text-xs text-muted-foreground">Frequency · 107.1 FM</p></div>{openingStationId==='ysfm-main'?<Loader2 className="size-5 shrink-0 animate-spin text-primary"/>:<Play className="size-5 shrink-0 text-primary"/>}</button></article>
  {error&&<div className="mb-3 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm">{error} <button className="ml-2 underline" onClick={()=>void load(query)}>Try again</button></div>}
  {loading&&<p className="py-8 text-center text-sm text-muted-foreground">Finding live radio stations…</p>}
  {!loading&&showFavorites&&visible.length===0&&<p className="rounded-xl border p-6 text-center text-sm text-muted-foreground">No saved stations yet. Tap a heart to add a favorite.</p>}
  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
   {visible.map(s=><article key={s.stationuuid} className="flex min-w-0 items-center gap-3 rounded-2xl border bg-card p-3 shadow-sm">
    <button onClick={()=>s.publicStation?window.location.assign('/station/'+encodeURIComponent(s.stationuuid)):s.custom?playStation(s):window.location.assign('/radio/'+encodeURIComponent(s.stationuuid))} className="flex min-w-0 flex-1 items-center gap-3 text-left">
     {filters.lowDataThumbnails?<div className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-muted"><Radio className="size-7 text-muted-foreground"/></div>:<StationLogo station={s}/>}
     <div className="min-w-0"><h3 className="truncate font-semibold">{s.name}</h3><p className="mt-1 flex items-center gap-1 truncate text-xs text-muted-foreground"><MapPin className="size-3 shrink-0"/>{[s.state,s.country].filter(Boolean).join(', ')||'Location not listed'}</p><p className="mt-1 truncate text-xs text-muted-foreground">{frequency(s)} · {s.codec||'Stream'} {s.bitrate?'· '+s.bitrate+' kbps':''}</p></div>
     {openingStationId===s.stationuuid?<Loader2 className="size-5 shrink-0 animate-spin text-primary"/>:<Play className="size-5 shrink-0 text-primary"/>}
    </button>
    <button aria-label={likes.includes(s.stationuuid)?'Remove from favorites':'Add to favorites'} onClick={()=>toggleLike(s.stationuuid)} className="flex size-10 shrink-0 items-center justify-center rounded-full border"><Heart className={likes.includes(s.stationuuid)?'size-5 fill-rose-500 text-rose-500':'size-5'}/></button>
   </article>)}
  </div>
  {!loading&&!error&&!showFavorites&&stations.length===0&&<p className="py-8 text-center text-sm text-muted-foreground">No radio stations found. Try another search.</p>}
 </section>
}
