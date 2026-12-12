'use client'

import {useCallback,useEffect,useState} from 'react'
import Link from 'next/link'
import {HardDrive,RefreshCw,Download} from 'lucide-react'

type StorageInfo={used:number;quota:number;free:number;downloadCount:number;downloadBytes:number}
const format=(n:number)=>n>=1024**3?(n/1024**3).toFixed(2)+' GB':n>=1024**2?(n/1024**2).toFixed(1)+' MB':(n/1024).toFixed(0)+' KB'

export function DeviceStorageAndApk(){
 const [info,setInfo]=useState<StorageInfo|null>(null)
 const [status,setStatus]=useState('Checking this device storage…')
 const [browserName,setBrowserName]=useState('Web browser')
 useEffect(()=>{const ua=navigator.userAgent;if(/Edg\//.test(ua))setBrowserName('Microsoft Edge');else if(/OPR\//.test(ua))setBrowserName('Opera');else if(/SamsungBrowser\//.test(ua))setBrowserName('Samsung Internet');else if(/Firefox\//.test(ua))setBrowserName('Firefox');else if(/Chrome\//.test(ua))setBrowserName('Google Chrome');else if(/Safari\//.test(ua))setBrowserName('Safari')},[])
 const refresh=useCallback(async()=>{
  try{
   const estimate=await navigator.storage?.estimate?.()
   let count=0,bytes=0
   if('indexedDB' in window){
    const request=indexedDB.open('ysfm-podcast-downloads',1)
    await new Promise<void>((resolve,reject)=>{
     request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains('episodes'))request.result.createObjectStore('episodes',{keyPath:'id'})}
     request.onerror=()=>reject(request.error)
     request.onsuccess=()=>{
      const db=request.result
      const get=db.transaction('episodes','readonly').objectStore('episodes').getAll()
      get.onsuccess=()=>{for(const item of get.result||[]){count++;bytes+=Number(item.blob?.size||0)};db.close();resolve()}
      get.onerror=()=>{db.close();reject(get.error)}
     }
    })
   }
   const quota=Number(estimate?.quota||0),used=Number(estimate?.usage||0)
   setInfo({used,quota,free:Math.max(0,quota-used),downloadCount:count,downloadBytes:bytes})
   setStatus(estimate?'Storage information provided by this phone/browser.':'Device storage estimate is not supported by this browser.')
  }catch{setStatus('Unable to read storage details. Your downloaded podcast files remain in this browser’s local storage.')}
 },[])
 useEffect(()=>{void refresh()},[refresh])
 return <section className="glass-panel space-y-4 rounded-2xl border border-emerald-300/25 p-4">
  <div className="flex items-center gap-2"><HardDrive className="text-emerald-200"/><h2 className="font-bold">Device Storage</h2></div>
  <div className="rounded-xl border border-white/10 bg-black/20 p-3">
   <div className="flex items-center justify-between gap-3"><div><p className="text-sm font-semibold">HOME RADIO PHILIPPINES · {browserName} storage</p><p className="text-xs text-muted-foreground">Podcast downloads are saved in this browser on this device.</p></div><button onClick={()=>void refresh()} aria-label="Refresh storage" className="rounded-lg border p-2"><RefreshCw className="size-4"/></button></div>
   {info&&<><div className="mt-3 grid grid-cols-2 gap-2"><div className="rounded-lg bg-white/5 p-3"><p className="text-xs text-muted-foreground">Used by website data</p><p className="text-lg font-black">{format(info.used)}</p></div><div className="rounded-lg bg-white/5 p-3"><p className="text-xs text-muted-foreground">Available quota</p><p className="text-lg font-black">{info.quota?format(info.free):'Not reported'}</p></div></div><div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-emerald-300" style={{width:(info.quota?Math.min(100,info.used/info.quota*100):0)+'%'}}/></div><p className="mt-2 text-xs text-muted-foreground">{info.downloadCount} podcast downloads · {format(info.downloadBytes)} stored offline</p></>}
   <p className="mt-2 text-xs text-muted-foreground">{status}</p>
  </div>
  <Link href="/downloads" className="flex items-center justify-center gap-2 rounded-xl border border-emerald-300/30 px-4 py-3 text-sm font-bold text-emerald-100"><Download className="size-4"/> Manage downloaded podcasts</Link>

 </section>
}
