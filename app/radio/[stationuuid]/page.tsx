'use client'

import {useEffect,useState} from 'react'
import {useParams,useRouter} from 'next/navigation'
import {ArrowLeft,Heart,MapPin,Play,Pause,Radio,ExternalLink} from 'lucide-react'

type Station={stationuuid:string;name:string;url:string;url_resolved?:string;homepage?:string;favicon?:string;country?:string;state?:string;tags?:string;language?:string;codec?:string;bitrate?:number;votes?:number}
const API='https://de1.api.radio-browser.info/json'
const cacheKey='ysfm-radio-favorites-v1'
function getFrequency(s:Station){const m=[s.name,s.tags,s.state].filter(Boolean).join(' ').match(/\b(\d{2,3}(?:\.\d{1,2})?)\s?(?:MHz|FM)\b/i);return m?m[1]+' FM':'Not listed by directory'}
export default function RadioStationPage(){
 const params=useParams<{stationuuid:string}>();const router=useRouter()
 const [station,setStation]=useState<Station|null>(null);const [loading,setLoading]=useState(true);const [error,setError]=useState('');const [playing,setPlaying]=useState(false);const [liked,setLiked]=useState(false)
 useEffect(()=>{try{const ids=JSON.parse(localStorage.getItem(cacheKey)||'[]');setLiked(ids.includes(params.stationuuid))}catch{};let active=true;(async()=>{try{const r=await fetch(API+'/stations/byuuid/'+encodeURIComponent(params.stationuuid),{cache:'no-store'});if(!r.ok)throw new Error('Unable to load this station.');const d=await r.json();if(!d?.[0])throw new Error('Station not found.');if(active)setStation(d[0])}catch(e){if(active)setError(e instanceof Error?e.message:'Station unavailable.')}finally{if(active)setLoading(false)}})();return()=>{active=false}},[params.stationuuid])
 useEffect(()=>()=>{const audio=document.getElementById('ysfm-directory-audio') as HTMLAudioElement|null;audio?.pause()},[])
 const toggleLike=()=>{try{const ids:string[]=JSON.parse(localStorage.getItem(cacheKey)||'[]');const next=ids.includes(params.stationuuid)?ids.filter(x=>x!==params.stationuuid):[...ids,params.stationuuid];localStorage.setItem(cacheKey,JSON.stringify(next));setLiked(next.includes(params.stationuuid))}catch{}}
 const togglePlay=async()=>{const audio=document.getElementById('ysfm-directory-audio') as HTMLAudioElement|null;if(!audio)return;if(playing){audio.pause();setPlaying(false)}else{try{await audio.play();setPlaying(true)}catch{setError('Hindi ma-play ang stream. Maaaring offline o blocked ang stream ng station.')}}}
 return <main className="mx-auto min-h-screen max-w-3xl px-4 pb-44 pt-5">
  <button onClick={()=>router.push('/')} className="mb-5 inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm"><ArrowLeft className="size-4"/> Back to Radio Browser</button>
  {loading&&<p className="py-16 text-center text-muted-foreground">Loading station…</p>}
  {error&&!station&&<div className="rounded-2xl border p-5 text-center">{error}<button onClick={()=>router.push('/')} className="mt-4 block w-full rounded-xl border p-3">Back to Home</button></div>}
  {station&&<><section className="rounded-3xl border bg-card p-5 text-center shadow-sm sm:p-8">
   <div className="mx-auto mb-5 flex size-36 items-center justify-center overflow-hidden rounded-3xl bg-muted">{station.favicon?<img src={station.favicon} alt={station.name+' logo'} className="size-full object-contain"/>:<Radio className="size-16 text-muted-foreground"/>}</div>
   <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Radio station</p><h1 className="mt-2 break-words text-2xl font-bold sm:text-3xl">{station.name}</h1>
   <p className="mt-2 flex items-center justify-center gap-1 text-sm text-muted-foreground"><MapPin className="size-4"/>{[station.state,station.country].filter(Boolean).join(', ')||'Location not listed'}</p>
   <div className="my-6 grid grid-cols-2 gap-3 text-left"><div className="rounded-xl bg-muted/60 p-3"><p className="text-xs text-muted-foreground">Frequency</p><p className="mt-1 font-semibold">{getFrequency(station)}</p></div><div className="rounded-xl bg-muted/60 p-3"><p className="text-xs text-muted-foreground">Audio stream</p><p className="mt-1 font-semibold">{[station.codec,station.bitrate?station.bitrate+' kbps':null].filter(Boolean).join(' · ')||'Live stream'}</p></div></div>
   <div className="flex items-center justify-center gap-3"><button onClick={()=>void togglePlay()} className="flex size-16 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg">{playing?<Pause className="size-7"/>:<Play className="ml-1 size-7"/>}</button><button onClick={toggleLike} className="flex size-12 items-center justify-center rounded-full border"><Heart className={liked?'size-6 fill-rose-500 text-rose-500':'size-6'}/></button></div>
   <audio id="ysfm-directory-audio" src={station.url_resolved||station.url} preload="none" onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onEnded={()=>setPlaying(false)} className="hidden"/>
   {error&&<p className="mt-4 text-sm text-destructive">{error}</p>}
   {station.homepage&&<a href={station.homepage} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex items-center gap-2 text-sm text-primary underline">Station website <ExternalLink className="size-4"/></a>}
  </section><p className="mt-4 text-center text-xs text-muted-foreground">Ang frequency ay ipinapakita lamang kung nakalista sa station metadata. Hindi lahat ng online radio ay may FM frequency record.</p></>}
 </main>
}
