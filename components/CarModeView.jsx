'use client'

import {useCallback,useEffect,useRef,useState} from 'react'
import {CarFront,Play,Pause,Rewind,FastForward,Radio,Headphones,Mic,Sun,Moon,X} from 'lucide-react'

type WakeLockHandle={release:()=>Promise<void>}
type WakeLockNavigator=Navigator & {wakeLock?:{request:(type:'screen')=>Promise<WakeLockHandle>}}

export function CarModeView(){
 const [enabled,setEnabled]=useState(false)
 const [night,setNight]=useState(false)
 const [eqEnabled,setEqEnabled]=useState(false)
 const [ptt,setPtt]=useState(false)
 const [status,setStatus]=useState('')
 const lock=useRef<WakeLockHandle|null>(null)
 const audioContext=useRef<AudioContext|null>(null)
 const eqNodes=useRef<{source:MediaElementAudioSourceNode;low: BiquadFilterNode;voice:BiquadFilterNode;gain:GainNode}|null>(null)

 const syncNight=useCallback(()=>{const hour=new Date().getHours();const isNight=hour>=18||hour<6;setNight(isNight);document.documentElement.classList.toggle('ysfm-car-night',isNight&&enabled)},[enabled])
 const releaseWakeLock=useCallback(()=>{const current=lock.current;lock.current=null;if(current)void current.release().catch(()=>{})},[])
 const requestWakeLock=useCallback(async()=>{if(!enabled||document.visibilityState!=='visible'||lock.current)return;const api=(navigator as WakeLockNavigator).wakeLock;if(!api){setStatus('Screen Wake Lock is not supported by this browser. Keep the phone connected to power and adjust its display timeout.');return}try{lock.current=await api.request('screen')}catch{setStatus('The phone or browser did not allow Screen Wake Lock. Keep the screen visible and check battery settings.')}},[enabled])

 useEffect(()=>{const read=()=>{let active=false,eq=false;try{active=localStorage.getItem('ysfm-car-mode-v1')==='true';eq=localStorage.getItem('ysfm-car-eq-v1')==='true'}catch{};setEnabled(active);setEqEnabled(eq)};read();const changed=()=>read();window.addEventListener('ysfm-car-mode-change',changed);window.addEventListener('ysfm-car-eq-change',changed);window.addEventListener('storage',changed);return()=>{window.removeEventListener('ysfm-car-mode-change',changed);window.removeEventListener('ysfm-car-eq-change',changed);window.removeEventListener('storage',changed)}},[])
 useEffect(()=>{document.documentElement.classList.toggle('ysfm-car-mode',enabled);syncNight();if(enabled)void requestWakeLock();else releaseWakeLock();return()=>{releaseWakeLock();document.documentElement.classList.remove('ysfm-car-mode','ysfm-car-night')}},[enabled,requestWakeLock,releaseWakeLock,syncNight])
 useEffect(()=>{const visibility=()=>{if(document.visibilityState==='visible')void requestWakeLock();else releaseWakeLock()};document.addEventListener('visibilitychange',visibility);const timer=window.setInterval(syncNight,60000);return()=>{document.removeEventListener('visibilitychange',visibility);window.clearInterval(timer)}},[requestWakeLock,releaseWakeLock,syncNight])

 useEffect(()=>{if(!eqEnabled)return;const audio=document.getElementById('ysfm-podcast-audio') as HTMLAudioElement|null;if(!audio)return;try{const src=new URL(audio.currentSrc||audio.src,location.href);if(src.origin!==location.origin){setStatus('Road-Noise EQ is limited to same-origin podcast audio to protect live radio playback.');return}const AudioContextClass=window.AudioContext;if(!AudioContextClass){setStatus('Web Audio EQ is not supported by this browser.');return}if(!eqNodes.current){const context=new AudioContextClass();const source=context.createMediaElementSource(audio);const low=context.createBiquadFilter();low.type='lowshelf';low.frequency.value=120;low.gain.value=-2;const voice=context.createBiquadFilter();voice.type='peaking';voice.frequency.value=3200;voice.Q.value=0.85;voice.gain.value=2.5;const gain=context.createGain();source.connect(low).connect(voice).connect(gain).connect(context.destination);audioContext.current=context;eqNodes.current={source,low,voice,gain}};void audioContext.current?.resume().catch(()=>{});setStatus('Road-Noise Voice EQ active for supported podcast playback.')}catch{setStatus('This audio source/browser cannot be routed through Web Audio. Original playback is unchanged.')}return()=>{}},[eqEnabled])

 const setCarMode=(value:boolean)=>{try{localStorage.setItem('ysfm-car-mode-v1',String(value))}catch{};setEnabled(value);window.dispatchEvent(new CustomEvent('ysfm-car-mode-change',{detail:{enabled:value}}));setStatus(value?'Car Mode enabled. Please set controls before driving.':'Car Mode closed.')}
 const togglePlayback=()=>{const audio=document.getElementById('ysfm-podcast-audio') as HTMLAudioElement|null;if(audio?.src){if(audio.paused)void audio.play().catch(()=>setStatus('Tap Play again after the podcast is ready.'));else audio.pause()}else window.dispatchEvent(new Event('ysfm-car-toggle-play'))}
 const seek=(seconds:number)=>{const audio=document.getElementById('ysfm-podcast-audio') as HTMLAudioElement|null;if(!audio?.src){setStatus('Rewind and forward are available while a podcast is playing.');return}try{audio.currentTime=Math.max(0,Math.min(Number.isFinite(audio.duration)?audio.duration:Infinity,audio.currentTime+seconds))}catch{setStatus('This podcast source does not support seeking.')}}

 const pttStart=()=>{setPtt(true);window.dispatchEvent(new Event('ysfm-live-room-ptt-start'));setStatus('Push-to-talk requested. Live Room must be connected and microphone permission granted.')}
 const pttEnd=()=>{setPtt(false);window.dispatchEvent(new Event('ysfm-live-room-ptt-end'))}
 const switchMode=(mode:'radio'|'podcast'|'room')=>{if(mode==='radio')window.location.href='/';else if(mode==='podcast')window.location.href='/podcasts';else{window.dispatchEvent(new Event('ysfm-car-open-live-room'));setStatus('Live Room is available only when its room feature is connected.')}} 

 if(!enabled)return <button onClick={()=>setCarMode(true)} aria-label="Enable Car Mode" className="fixed right-3 top-[max(5rem,env(safe-area-inset-top))] z-40 flex items-center gap-2 rounded-full border border-amber-300/40 bg-zinc-950/95 px-4 py-3 text-sm font-black text-amber-100 shadow-xl backdrop-blur"><CarFront className="size-5"/>Car Mode</button>
 return <div className="fixed inset-0 z-[120] overflow-y-auto bg-black text-white" style={{paddingTop:'env(safe-area-inset-top)',paddingBottom:'env(safe-area-inset-bottom)'}}>
  <div className="mx-auto flex min-h-full w-full max-w-xl flex-col justify-between gap-5 p-4">
   <header className="flex items-center justify-between"><div><p className="text-xs font-bold tracking-[.24em] text-amber-300">YS FM 107.1</p><h1 className="text-2xl font-black">Car Dashboard</h1><p className="text-xs text-zinc-400">{night?'Night display · dimmed':'Day display'}</p></div><div className="flex items-center gap-2"><span className="rounded-full border border-white/15 px-3 py-2 text-xs">{night?<Moon className="inline size-4"/>:<Sun className="inline size-4"/>} {night?'NIGHT':'DAY'}</span><button onClick={()=>setCarMode(false)} className="flex size-12 items-center justify-center rounded-2xl border border-white/20" aria-label="Close Car Mode"><X/></button></div></header>
   <section className="grid grid-cols-2 gap-3"><button onClick={()=>{window.dispatchEvent(new Event('ysfm-car-toggle-play'));togglePlayback()}} className="col-span-2 flex min-h-32 items-center justify-center gap-4 rounded-3xl bg-amber-300 text-black active:scale-[.98]"><Play className="size-12 fill-current"/><span className="text-3xl font-black">PLAY / PAUSE</span></button><button onClick={()=>seek(-15)} className="flex min-h-24 flex-col items-center justify-center gap-2 rounded-3xl border border-white/20 bg-zinc-900 text-xl font-black"><Rewind className="size-8"/>15 SEC</button><button onClick={()=>seek(30)} className="flex min-h-24 flex-col items-center justify-center gap-2 rounded-3xl border border-white/20 bg-zinc-900 text-xl font-black"><FastForward className="size-8"/>30 SEC</button></section>
   <section className="grid grid-cols-3 gap-2"><button onClick={()=>switchMode('radio')} className="min-h-20 rounded-2xl border border-cyan-300/40 bg-cyan-300/10 text-lg font-black"><Radio className="mx-auto mb-1 size-6"/>RADIO</button><button onClick={()=>switchMode('podcast')} className="min-h-20 rounded-2xl border border-violet-300/40 bg-violet-300/10 text-lg font-black"><Headphones className="mx-auto mb-1 size-6"/>PODCAST</button><button onClick={()=>switchMode('room')} className="min-h-20 rounded-2xl border border-rose-300/40 bg-rose-300/10 text-lg font-black"><Mic className="mx-auto mb-1 size-6"/>LIVE ROOM</button></section>
   <button onPointerDown={pttStart} onPointerUp={pttEnd} onPointerLeave={pttEnd} onPointerCancel={pttEnd} className={'min-h-32 touch-none rounded-full border-4 text-2xl font-black shadow-2xl '+(ptt?'border-rose-200 bg-rose-500 text-white':'border-rose-300/60 bg-rose-950 text-rose-100')}><Mic className="mx-auto mb-2 size-10"/>{ptt?'RELEASE TO STOP':'HOLD TO TALK'}</button>
   <footer className="space-y-2"><p role="status" className="min-h-10 text-center text-sm text-amber-100/80">{status||'Keep your eyes on the road. Use voice controls or stop safely before touching the screen.'}</p><p className="text-center text-[11px] text-zinc-500">Car Mode dims this dashboard only. Wake Lock works only on supported devices while the page stays visible. Never use video while driving.</p></footer>
  </div>
 </div>
}
