'use client'

import {useEffect,useMemo,useState} from 'react'
import Link from 'next/link'
import {Heart,Radio,Search,RefreshCw,MapPin,Play,Globe,Shuffle} from 'lucide-react'

type Station={stationuuid:string;name:string;url:string;url_resolved?:string;homepage?:string;favicon?:string;country?:string;countrycode?:string;state?:string;tags?:string;language?:string;codec?:string;bitrate?:number;lastcheckok?:number;votes?:number}
const API='https://de1.api.radio-browser.info/json'
const cacheKey='ysfm-radio-favorites-v1'
const MAIN_ID='ysfm-main-station'
const RJ_FM_STATION={id:'rj-fm-100-3',name:'RJ FM 100.3',url:'http://111.125.87.226:8000/rjfm',country:'Philippines'}
function readLikes():string[]{try{return JSON.parse(localStorage.getItem(cacheKey)||'[]')}catch{return []}}
function frequency(s:Station){const text=[s.name,s.tags,s.state].filter(Boolean).join(' ');const match=text.match(/\b(\d{2,3}(?:\.\d{1,2})?)\s?(?:MHz|FM)\b/i);return match?match[1]+' FM':'Not listed'}
function logo(s:Station){if(s.favicon)return s.favicon;if(s.homepage){try{return new URL('/favicon.ico',s.homepage).toString()}catch{}}return ''}

export function RadioBrowser(){
 const [query,setQuery]=useState('')
 const [stations,setStations]=useState<Station[]>([])
 const [likes,setLikes]=useState<string[]>([])
 const [loading,setLoading]=useState(true)
 const [error,setError]=useState('')
 const [showFavorites,setShowFavorites]=useState(false)
 const [filters,setFilters]=useState({hideDead:true,safeMode:false,language:'any',lucky:true,shake:false,shakeAction:'next-favorite' as 'next-favorite'|'mute'|'snooze',lowDataThumbnails:false})
 const load=async(term='')=>{
  setLoading(true);setError('')
  try{
   const params=new URLSearchParams({hidebroken:'true',limit:'100',order:'clicktrend',reverse:'true'})
   if(term.trim())params.set('name',term.trim())
   else {params.set('countrycode','PH');params.set('order','votes');params.set('reverse','true')}
   const response=await fetch(API+'/stations/search?'+params.toString(),{headers:{'Accept':'application/json'},cache:'no-store'})
   if(!response.ok)throw new Error('Radio Browser is temporarily unavailable.')
   const data=await response.json() as Station[]
   setStations(data.filter(s=>s.stationuuid&&s.name&&(s.url_resolved||s.url)))
  }catch(e){setError(e instanceof Error?e.message:'Unable to load radio stations.');setStations([])}
  finally{setLoading(false)}
 }
 useEffect(()=>{setLikes(readLikes());try{const p=JSON.parse(localStorage.getItem('ysfm-settings-v1')||'{}');setFilters({hideDead:p.hideDeadStations!==false,safeMode:p.safeMode===true,language:p.languagePriority||'any',lucky:p.luckyStation!==false,shake:p.shakeToRandom===true,shakeAction:p.shakeAction||'next-favorite',lowDataThumbnails:p.lowDataThumbnails===true})}catch{};const refresh=()=>{try{const p=JSON.parse(localStorage.getItem('ysfm-settings-v1')||'{}');setFilters({hideDead:p.hideDeadStations!==false,safeMode:p.safeMode===true,language:p.languagePriority||'any',lucky:p.luckyStation!==false,shake:p.shakeToRandom===true})}catch{}};window.addEventListener('ysfm-settings-updated',refresh);return()=>window.removeEventListener('ysfm-settings-updated',refresh)},[])
 const visible=useMemo(()=>{let list=showFavorites?stations.filter(s=>likes.includes(s.stationuuid)):stations;if(filters.hideDead)list=list.filter(s=>s.lastcheckok!==0);if(filters.safeMode)list=list.filter(s=>!/(adult|explicit|erotic|sex|xxx|18\+)/i.test([s.name,s.tags].join(' ')));if(filters.language!=='any')list=list.filter(s=>{const lang=(s.language||'').toLowerCase();return filters.language==='bisaya'?(lang.includes('cebuano')||lang.includes('bisaya')):lang.includes(filters.language)});return list},[stations,likes,showFavorites,filters])
 const playRandom=()=>{if(!filters.lucky||!visible.length)return;const station=visible[Math.floor(Math.random()*visible.length)];window.dispatchEvent(new CustomEvent('ysfm-play-directory-station',{detail:{name:station.name,url:station.url_resolved||station.url,favicon:station.favicon,country:station.country}}))}
 useEffect(()=>{if(!filters.shake)return;let last=0;const motion=(event:DeviceMotionEvent)=>{const a=event.accelerationIncludingGravity;if(!a)return;const force=Math.abs(a.x||0)+Math.abs(a.y||0)+Math.abs(a.z||0);if(force<=32||Date.now()-last<=1800)return;last=Date.now();if(filters.shakeAction==='mute'){const muted=localStorage.getItem('ysfm-shake-muted')==='true';localStorage.setItem('ysfm-shake-muted',String(!muted));window.dispatchEvent(new Event('ysfm-shake-mute-updated'));return}if(filters.shakeAction==='snooze'){const until=Number(localStorage.getItem('ysfm-sleep-until')||0);localStorage.setItem('ysfm-sleep-until',String(Math.max(Date.now(),until)+600000));window.dispatchEvent(new Event('ysfm-sleep-updated'));return}const favorites=visible.filter(s=>likes.includes(s.stationuuid));if(favorites.length){const lastId=localStorage.getItem('ysfm-last-favorite-station');const index=favorites.findIndex(s=>s.stationuuid===lastId);const next=favorites[(index+1)%favorites.length];localStorage.setItem('ysfm-last-favorite-station',next.stationuuid);window.dispatchEvent(new CustomEvent('ysfm-play-directory-station',{detail:{name:next.name,url:next.url_resolved||next.url,favicon:next.favicon,country:next.country}}))}else playRandom()};window.addEventListener('devicemotion',motion);return()=>window.removeEventListener('devicemotion',motion)},[filters.lucky,filters.shake,filters.shakeAction,visible,likes])
 const toggleLike=(id:string)=>{const next=likes.includes(id)?likes.filter(x=>x!==id):[...likes,id];setLikes(next);try{localStorage.setItem(cacheKey,JSON.stringify(next))}catch{}}
 const searchTerm=query.trim().toLowerCase()
 const mainMatches=!searchTerm||'ys fm 107.1'.includes(searchTerm)||searchTerm.includes('ys fm')
 const rjMatches=!searchTerm||'rj fm 100.3'.includes(searchTerm)||searchTerm.includes('rj fm')||searchTerm.includes('100.3')
 const showMain=mainMatches&&(!showFavorites||likes.includes(MAIN_ID))
 const showRJ=rjMatches&&(!showFavorites||likes.includes(RJ_FM_STATION.id))
 return <section className="mt-6 scroll-mt-6">
  <div className="mb-3 flex justify-end"><Link href="/radio-map" className="inline-flex items-center gap-2 rounded-xl border border-emerald-300/30 bg-emerald-300/10 px-3 py-2 text-xs font-semibold text-emerald-100"><Globe className="size-4"/> Radio Globe</Link></div><form className="mb-4 flex gap-2" onSubmit={e=>{e.preventDefault();setShowFavorites(false);void load(query)}}>
   <div className="relative min-w-0 flex-1"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search YS FM 107.1 or radio stations..." className="w-full rounded-xl border bg-background py-3 pl-10 pr-3"/></div>
   <button type="submit" className="rounded-xl bg-primary px-4 font-semibold text-primary-foreground">Search</button>
   <button type="button" aria-label="Show favorites" onClick={()=>setShowFavorites(v=>!v)} className={'rounded-xl border p-3 '+(showFavorites?'bg-primary text-primary-foreground':'')}><Heart className="size-5"/></button>
   <button type="button" aria-label="Refresh stations" onClick={()=>void load(query)} className="rounded-xl border p-3"><RefreshCw className={loading?'size-5 animate-spin':'size-5'}/></button>
  </form>
  {filters.lucky&&<button type="button" disabled={loading||visible.length===0} onClick={playRandom} className="mb-4 flex w-full items-center justify-center gap-2 rounded-xl border border-fuchsia-300/30 bg-fuchsia-300/10 px-4 py-3 text-sm font-bold text-fuchsia-100 disabled:opacity-40"><Shuffle className="size-4"/> I'm Feeling Lucky · Random Philippine Station</button>}
  {error&&<div className="mb-3 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm">{error} <button className="ml-2 underline" onClick={()=>void load(query)}>Try again</button></div>}
  {loading&&<p className="py-8 text-center text-sm text-muted-foreground">Finding live radio stations…</p>}
  {!loading&&showFavorites&&visible.length===0&&!showMain&&<p className="rounded-xl border p-6 text-center text-sm text-muted-foreground">No saved stations yet. Tap a heart to add a favorite.</p>}
  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
   {showRJ&&<article className="flex min-w-0 items-center gap-3 rounded-2xl border border-primary/40 bg-card p-3 shadow-sm">
    <button onClick={()=>window.dispatchEvent(new CustomEvent('ysfm-play-directory-station',{detail:{name:RJ_FM_STATION.name,url:RJ_FM_STATION.url,country:RJ_FM_STATION.country}}))} className="flex min-w-0 flex-1 items-center gap-3 text-left"><div className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Radio className="size-7"/></div><div className="min-w-0"><h3 className="truncate font-semibold">{RJ_FM_STATION.name}</h3><p className="mt-1 truncate text-xs text-muted-foreground">Philippines · Direct IP stream</p></div><Play className="size-5 shrink-0 text-primary"/></button>
    <button aria-label={likes.includes(RJ_FM_STATION.id)?'Remove RJ FM from favorites':'Add RJ FM to favorites'} onClick={()=>toggleLike(RJ_FM_STATION.id)} className="flex size-10 shrink-0 items-center justify-center rounded-full border"><Heart className={likes.includes(RJ_FM_STATION.id)?'size-5 fill-rose-500 text-rose-500':'size-5'}/></button>
   </article>}
   {showMain&&<article className="flex min-w-0 items-center gap-3 rounded-2xl border border-primary/40 bg-card p-3 shadow-sm">
    <button onClick={()=>window.dispatchEvent(new Event('ysfm-play-main-station'))} className="flex min-w-0 flex-1 items-center gap-3 text-left"><img src="/ys-fm-logo.svg" alt="YS FM 107.1" className="size-14 shrink-0 rounded-xl object-contain"/><div className="min-w-0"><h3 className="truncate font-semibold">YS FM 107.1</h3></div><Play className="size-5 shrink-0 text-primary"/></button>
    <button aria-label={likes.includes(MAIN_ID)?'Remove YS FM from favorites':'Add YS FM to favorites'} onClick={()=>toggleLike(MAIN_ID)} className="flex size-10 shrink-0 items-center justify-center rounded-full border"><Heart className={likes.includes(MAIN_ID)?'size-5 fill-rose-500 text-rose-500':'size-5'}/></button>
    <button aria-label="Refresh YS FM stream" onClick={()=>window.dispatchEvent(new Event('ysfm-refresh-main-station'))} className="flex size-10 shrink-0 items-center justify-center rounded-full border"><RefreshCw className="size-5"/></button>
   </article>}
   {visible.map(s=><article key={s.stationuuid} className="flex min-w-0 items-center gap-3 rounded-2xl border bg-card p-3 shadow-sm">
    <button onClick={()=>window.location.assign('/radio/'+encodeURIComponent(s.stationuuid))} className="flex min-w-0 flex-1 items-center gap-3 text-left">
     <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted">{logo(s)&&!filters.lowDataThumbnails?<img src={logo(s)} alt="" loading="lazy" className="size-full object-contain"/>:<Radio className="size-7 text-muted-foreground"/>}</div>
     <div className="min-w-0"><h3 className="truncate font-semibold">{s.name}</h3><p className="mt-1 flex items-center gap-1 truncate text-xs text-muted-foreground"><MapPin className="size-3 shrink-0"/>{[s.state,s.country].filter(Boolean).join(', ')||'Location not listed'}</p><p className="mt-1 truncate text-xs text-muted-foreground">{frequency(s)} · {s.codec||'Stream'} {s.bitrate?'· '+s.bitrate+' kbps':''}</p></div>
     <Play className="size-5 shrink-0 text-primary"/>
    </button>
    <button aria-label={likes.includes(s.stationuuid)?'Remove from favorites':'Add to favorites'} onClick={()=>toggleLike(s.stationuuid)} className="flex size-10 shrink-0 items-center justify-center rounded-full border"><Heart className={likes.includes(s.stationuuid)?'size-5 fill-rose-500 text-rose-500':'size-5'}/></button>
   </article>)}
  </div>
  {!loading&&!error&&!showFavorites&&stations.length===0&&<p className="py-8 text-center text-sm text-muted-foreground">No radio stations found. Try another search.</p>}
 </section>
}
