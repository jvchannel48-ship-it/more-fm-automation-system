'use client'
import {useEffect,useState} from 'react'
import {Gift,Sparkles,Radio,CheckCircle2,Clock} from 'lucide-react'
const PRO_KEY='ysfm-pro-until'
const DJ_KEY='ysfm-dj-until'
const DAY=86400000
function expiry(key:string){try{const n=Number(localStorage.getItem(key)||0);if(n>Date.now())return n;localStorage.removeItem(key)}catch{}return 0}
export function UpgradeOffer(){
 const [pro,setPro]=useState(0),[dj,setDj]=useState(0)
 useEffect(()=>{setPro(expiry(PRO_KEY));setDj(expiry(DJ_KEY))},[])
 const activate=(key:string,days:number)=>{const until=Date.now()+days*DAY;localStorage.setItem(key,String(until));window.location.reload()}
 const date=(n:number)=>new Date(n).toLocaleDateString('en-PH',{year:'numeric',month:'long',day:'numeric'})
 return <section className="space-y-4">
  <div className="rounded-3xl border bg-card p-4">
   <div className="flex items-center gap-3"><span className="flex size-12 items-center justify-center rounded-2xl bg-primary/15 text-primary"><Sparkles className="size-6"/></span><div><h2 className="font-bold">YS FM PRO</h2><p className="text-xs text-muted-foreground">Free 1-year PRO offer</p></div></div>
   <ul className="my-4 grid gap-2 text-sm sm:grid-cols-2">{['PRO player appearance','Extra listening controls','Premium station experience','PRO features while active'].map(x=><li key={x} className="flex items-center gap-2"><CheckCircle2 className="size-4 text-primary"/>{x}</li>)}</ul>
   {pro>Date.now()?<p className="mb-3 flex items-center gap-2 text-sm text-green-500"><Clock className="size-4"/>Active until {date(pro)}</p>:<p className="mb-3 text-xs text-muted-foreground">When the offer expires, YS FM automatically returns to its regular mode.</p>}
   <button onClick={()=>activate(PRO_KEY,365)} className="w-full rounded-xl bg-primary px-4 py-3 font-semibold text-primary-foreground">{pro>Date.now()?'Refresh YS FM PRO':'Switch YS FM PRO · FREE 1 YEAR'}</button>
  </div>
  <div className="rounded-3xl border bg-card p-4">
   <div className="flex items-center gap-3"><span className="flex size-12 items-center justify-center rounded-2xl bg-primary/15 text-primary"><Radio className="size-6"/></span><div><h2 className="font-bold">JOIN US LIVE DJ</h2><p className="text-xs text-muted-foreground">Free 2-year DJ Studio access</p></div></div>
   <p className="my-3 text-sm text-muted-foreground">Unlock the Live DJ studio with microphone controls, a local song queue, search, background audio, voice ducking and equalizer.</p>
   {dj>Date.now()?<p className="mb-3 flex items-center gap-2 text-sm text-green-500"><Clock className="size-4"/>Active until {date(dj)}</p>:<p className="mb-3 text-xs text-muted-foreground">DJ Studio access expires after 2 years and returns to regular YS FM.</p>}
   <button onClick={()=>activate(DJ_KEY,730)} className="w-full rounded-xl border border-primary px-4 py-3 font-semibold">{dj>Date.now()?'Refresh DJ access':'JOIN US LIVE DJ · FREE 2 YEARS'}</button>
  </div>
 </section>
}
