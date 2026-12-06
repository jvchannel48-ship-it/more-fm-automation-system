'use client'
import {useEffect,useRef,useState} from 'react'
import {usePathname} from 'next/navigation'
import useSWR from 'swr'
import {Loader2,Pause,Play,Moon,Radio,RefreshCw} from 'lucide-react'
import {Button} from '@/components/ui/button'
import {useBroadcast} from '@/hooks/use-broadcast'
import type {NowResponse} from '@/lib/types'
const fetcher=(url:string)=>fetch(url,{cache:'no-store'}).then(r=>r.json() as Promise<NowResponse>)
export function RadioPlayer(){
 const pathname=usePathname()
 const [playing,setPlaying]=useState(false)
 const [directoryStation,setDirectoryStation]=useState<{name:string;url:string;favicon?:string;country?:string}|null>(null)
 const [directoryPlaying,setDirectoryPlaying]=useState(false)
 const [directoryError,setDirectoryError]=useState('')
 const directoryAudio=useRef<HTMLAudioElement|null>(null)
 const [listenerId,setListenerId]=useState('')
 const [playbackPrefs,setPlaybackPrefs]=useState({wifiOnly:false,backgroundPlay:true,dataSaver:false})
 const [wifiBlocked,setWifiBlocked]=useState(false)
 useEffect(()=>{try{const p=JSON.parse(localStorage.getItem('ysfm-settings-v1')||'{}');setPlaybackPrefs({wifiOnly:p.wifiOnly===true,backgroundPlay:p.backgroundPlay!==false,dataSaver:p.dataSaver===true})}catch{};const refresh=()=>{try{const p=JSON.parse(localStorage.getItem('ysfm-settings-v1')||'{}');setPlaybackPrefs({wifiOnly:p.wifiOnly===true,backgroundPlay:p.backgroundPlay!==false,dataSaver:p.dataSaver===true})}catch{}};window.addEventListener('ysfm-settings-updated',refresh);window.addEventListener('storage',refresh);return()=>{window.removeEventListener('ysfm-settings-updated',refresh);window.removeEventListener('storage',refresh)}},[])
 useEffect(()=>{try{let id=sessionStorage.getItem('ysfm-listener-id');if(!id){id=crypto.randomUUID();sessionStorage.setItem('ysfm-listener-id',id)}setListenerId(id)}catch{}},[])
 const {data,error,mutate}=useSWR('/api/now',fetcher,{refreshInterval:playing?8000:(playbackPrefs.dataSaver?60000:15000),keepPreviousData:true,revalidateOnFocus:true})
 const {buffering,unlock}=useBroadcast(data,playing&&!directoryStation,0.7)
 useEffect(()=>{const audio=new Audio();audio.preload='none';directoryAudio.current=audio;const onPlay=()=>{setDirectoryPlaying(true);setDirectoryError('')};const onPause=()=>setDirectoryPlaying(false);const onError=()=>{setDirectoryPlaying(false);setDirectoryError('Unable to play this station. The stream may be offline or blocking playback.')};audio.addEventListener('play',onPlay);audio.addEventListener('pause',onPause);audio.addEventListener('error',onError);const start=(event:Event)=>{const station=(event as CustomEvent).detail as {name:string;url:string;favicon?:string;country?:string};if(!station?.url)return;setPlaying(false);setDirectoryError('');setDirectoryStation(station);audio.pause();audio.src=station.url;audio.load();audio.play().catch(()=>{setDirectoryPlaying(false);setDirectoryError('Unable to play this station. The stream may be offline or blocking playback.')})};const startMain=()=>{audio.pause();setDirectoryStation(null);setDirectoryError('');unlock();setPlaying(true)};const refreshMain=()=>{audio.pause();setDirectoryStation(null);setDirectoryError('');setPlaying(false);void mutate();window.setTimeout(()=>{unlock();setPlaying(true)},180)};window.addEventListener('ysfm-play-directory-station',start);window.addEventListener('ysfm-play-main-station',startMain);window.addEventListener('ysfm-refresh-main-station',refreshMain);return()=>{window.removeEventListener('ysfm-play-directory-station',start);window.removeEventListener('ysfm-play-main-station',startMain);window.removeEventListener('ysfm-refresh-main-station',refreshMain);audio.removeEventListener('play',onPlay);audio.removeEventListener('pause',onPause);audio.removeEventListener('error',onError);audio.pause();directoryAudio.current=null}},[unlock,mutate])
 const toggleDirectory=()=>{const audio=directoryAudio.current;if(!audio)return;if(directoryPlaying)audio.pause();else audio.play().catch(()=>{setDirectoryPlaying(false);setDirectoryError('Unable to play this station. The stream may be offline or blocking playback.')})}
 useEffect(()=>{const check=()=>{const conn=(navigator as any).connection;const blocked=playbackPrefs.wifiOnly&&conn?.type!=='wifi';setWifiBlocked(blocked);if(blocked)setPlaying(false)};check();const conn=(navigator as any).connection;conn?.addEventListener?.('change',check);return()=>conn?.removeEventListener?.('change',check)},[playbackPrefs.wifiOnly])
 useEffect(()=>{const tick=()=>{const until=Number(localStorage.getItem('ysfm-sleep-until')||0);if(until>0&&Date.now()>=until){localStorage.setItem('ysfm-sleep-until','0');setPlaying(false);directoryAudio.current?.pause()}};tick();const id=window.setInterval(tick,1000);const refresh=()=>tick();window.addEventListener('ysfm-sleep-updated',refresh);return()=>{window.clearInterval(id);window.removeEventListener('ysfm-sleep-updated',refresh)}},[])
 useEffect(()=>{if(!('mediaSession' in navigator)||!playbackPrefs.backgroundPlay)return;try{navigator.mediaSession.setActionHandler('play',()=>{unlock();setPlaying(true)});navigator.mediaSession.setActionHandler('pause',()=>setPlaying(false))}catch{};return()=>{try{navigator.mediaSession.setActionHandler('play',null);navigator.mediaSession.setActionHandler('pause',null)}catch{}}},[playbackPrefs.backgroundPlay,unlock])
 const offAir=data?.offAir??false;const loading=!data&&!error
 useEffect(()=>{if(!playing||buffering||offAir||error||!listenerId)return;const ping=()=>fetch('/api/radio-listener',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionId:listenerId}),keepalive:true}).catch(()=>{});ping();const timer=window.setInterval(ping,30000);return()=>{window.clearInterval(timer);fetch('/api/radio-listener',{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({sessionId:listenerId}),keepalive:true}).catch(()=>{})}},[playing,buffering,offAir,error,listenerId])
 if(pathname==='/ys-tv'||pathname.startsWith('/discover-all'))return null
 return <div className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] inset-x-0 z-30 border-t border-white/10 bg-zinc-900/95 backdrop-blur-xl">
  <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-2.5">
   <div className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-primary/10 text-primary">{directoryStation?.favicon?<img src={directoryStation.favicon} alt="" className="size-full object-contain"/>:<Radio className="size-6"/>}</div>
   <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{directoryStation?.name||"YS FM 107.1"}</p><p className="truncate text-xs text-muted-foreground">{directoryError|| (directoryStation?directoryStation.country||"Radio station":wifiBlocked?'Wi-Fi only is enabled':error?'Unable to play stream. The station may be offline or blocking playback.':loading?'Connecting to station…':offAir?'Currently off air':'Live stream')}</p></div>
   {directoryError&&<Button variant="ghost" size="icon" className="size-10 shrink-0" aria-label="Retry station" onClick={()=>{const s=directoryStation;if(s)window.dispatchEvent(new CustomEvent('ysfm-play-directory-station',{detail:s}))}}><RefreshCw className="size-5"/></Button>}
   <Button variant="ghost" size="icon" className="size-12 shrink-0" aria-label={directoryStation?(directoryPlaying?'Pause station':'Play station'):(playing?'Pause live radio':'Play live radio')} disabled={!directoryStation&&(offAir||loading||!!error||wifiBlocked)} onClick={()=>{if(directoryStation){toggleDirectory();return}unlock();setPlaying(p=>!p)}}>{directoryStation?(directoryPlaying?<Pause className="size-7"/>:<Play className="size-7"/>):loading?<Loader2 className="animate-spin"/>:offAir?<Moon/>:playing&&buffering?<Loader2 className="animate-spin"/>:playing?<Pause className="size-7"/>:<Play className="size-7"/>}</Button>
  </div>
 </div>
}
