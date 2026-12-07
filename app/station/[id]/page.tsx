'use client'

import {useEffect,useState} from 'react'
import {useParams,useRouter} from 'next/navigation'
import Link from 'next/link'
import {ArrowLeft,Radio,MapPin,Play,Loader2,Share2,Copy,ExternalLink} from 'lucide-react'
import {radioRest} from '@/lib/radio-platform'

type Station={id:string;name:string;frequency:string|null;genre:string;country:string;location:string|null;stream_url:string|null;logo_url:string|null;cover_url:string|null;description:string|null;facebook_url:string|null;email:string|null;website_url:string|null;phone:string|null;language:string|null;social_links:Record<string,string>|null;is_published:boolean}

export default function PublicStationPage(){
 const params=useParams<{id:string}>();const router=useRouter()
 const [station,setStation]=useState<Station|null>(null);const [loading,setLoading]=useState(true);const [error,setError]=useState('');const [starting,setStarting]=useState(false);const [copied,setCopied]=useState(false)
 useEffect(()=>{let active=true;const load=async()=>{setLoading(true);setError('');try{const rows=await radioRest('radio_stations?select=id,name,frequency,genre,country,location,stream_url,logo_url,cover_url,description,facebook_url,email,website_url,phone,language,social_links,is_published&id=eq.'+encodeURIComponent(params.id)+'&is_published=eq.true');if(!rows?.[0])throw new Error('This station is not available or is not published.');if(active)setStation(rows[0])}catch(e){if(active)setError(e instanceof Error?e.message:'Unable to load this station.')}finally{if(active)setLoading(false)}};void load();return()=>{active=false}},[params.id])
 useEffect(()=>{const status=(event:Event)=>{const detail=(event as CustomEvent).detail as {stationId?:string;status?:string};if(detail?.stationId===params.id&&detail.status==='playing')setStarting(false);if(detail?.stationId===params.id&&detail.status==='error')setStarting(false)};window.addEventListener('ysfm-directory-station-status',status);return()=>window.removeEventListener('ysfm-directory-station-status',status)},[params.id])
 const url=()=>window.location.origin+'/station/'+encodeURIComponent(params.id)
 const share=async()=>{const link=url();try{if(navigator.share){await navigator.share({title:station?.name||'Radio station',text:'Listen live to '+(station?.name||'this radio station'),url:link})}else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(link);setCopied(true)}else window.prompt('Copy station link:',link)}catch(e){if(e instanceof Error&&e.name!=='AbortError')setError('Unable to share this station link.')}}
 const listen=()=>{if(!station)return;if(!station.stream_url){setError('This station has no live audio source configured yet. The station owner must add an authorized stream in My Station Dashboard.');return}setStarting(true);window.dispatchEvent(new CustomEvent('ysfm-play-directory-station',{detail:{name:station.name,url:station.stream_url,favicon:station.logo_url||undefined,country:[station.location,station.country].filter(Boolean).join(', '),stationId:station.id}}))}
 return <main className="mx-auto min-h-screen max-w-2xl space-y-4 px-4 pb-44 pt-5">
  <Link href="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground"><ArrowLeft className="size-4"/> Back to Home</Link>
  {loading&&<div className="flex flex-col items-center gap-3 py-20 text-muted-foreground"><Loader2 className="size-9 animate-spin text-primary"/><p>Loading radio station…</p></div>}
  {error&&!station&&<section className="rounded-2xl border p-6 text-center"><Radio className="mx-auto mb-3 size-10 text-muted-foreground"/><p className="text-sm">{error}</p><button onClick={()=>router.push('/')} className="mt-4 rounded-xl border px-4 py-2 text-sm">Back to Home</button></section>}
  {station&&<section className="overflow-hidden rounded-3xl border bg-card shadow-xl">
   {station.cover_url&&<div className="h-44 w-full overflow-hidden"><img src={station.cover_url} alt={station.name+' cover'} className="h-full w-full object-cover"/></div>}<div className="flex flex-col items-center gap-3 bg-gradient-to-br from-primary/15 via-card to-card px-5 py-8 text-center">
    <div className="flex size-28 items-center justify-center overflow-hidden rounded-3xl border bg-background shadow-lg">{station.logo_url?<img src={station.logo_url} alt={station.name+' logo'} className="size-full object-contain"/>:<Radio className="size-14 text-primary"/>}</div>
    <h1 className="break-words text-2xl font-black">{station.name}</h1>
    <p className="flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="size-4"/>{[station.location,station.country].filter(Boolean).join(', ')||'Location not listed'}</p>
    <p className="text-xs text-muted-foreground">{station.frequency||'Frequency not listed'} · {station.genre}</p>
    <div className="mt-2 flex flex-wrap justify-center gap-3">
     <button onClick={listen} disabled={starting||!station.stream_url} className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-bold text-primary-foreground shadow-lg transition active:scale-95 disabled:opacity-70">{starting?<Loader2 className="size-5 animate-spin"/>:<Play className="size-5"/>}{station.stream_url?'Listen Live':'Audio Not Set Up'}</button>
     <button onClick={()=>void share()} className="inline-flex items-center gap-2 rounded-full border px-5 py-3 text-sm font-bold shadow-md transition active:scale-95"><Share2 className="size-4"/>{copied?'Link Copied':'Share Station'}</button>
    </div>
   </div>
   <div className="space-y-3 p-5">
    
    {!station.stream_url&&}{station.description&&<p className="whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{station.description}</p>}
    <div className="space-y-2 rounded-xl border p-4"><p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Contact & Social Media</p>{station.email&&<a href={'mailto:'+station.email} className="block break-all text-sm text-primary underline">Email: {station.email}</a>}{station.phone&&<a href={'tel:'+station.phone} className="block text-sm text-primary underline">Phone: {station.phone}</a>}{station.website_url&&<a href={station.website_url} target="_blank" rel="noreferrer" className="block break-all text-sm text-primary underline">Website <ExternalLink className="inline size-3"/></a>}<p className="text-sm text-muted-foreground">Broadcast language: {station.language||'Not specified'}</p>{Object.entries(station.social_links||{}).map(([platform,url])=><a key={platform} href={url} target="_blank" rel="noreferrer" className="block break-all text-sm text-primary underline">{platform} <ExternalLink className="inline size-3"/></a>)}{station.facebook_url&&!station.social_links?.Facebook&&<a href={station.facebook_url} target="_blank" rel="noreferrer" className="block text-sm text-primary underline">Facebook <ExternalLink className="inline size-3"/></a>}</div>
   </div>
  </section>}
 </main>
}
