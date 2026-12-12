'use client'
import {useEffect,useState} from 'react'
import {Pause,Play,SkipBack,SkipForward,X,Headphones} from 'lucide-react'
type Track={audioUrl:string;title:string;published?:string;duration?:string;showName?:string;showId?:string;artworkUrl?:string}
export function PodcastPlaybackManager(){
 const [track,setTrack]=useState<Track|null>(null)
 const [playing,setPlaying]=useState(false)
 const [progress,setProgress]=useState(0)
 const [duration,setDuration]=useState(0)
 const [queue,setQueue]=useState<Track[]>([])
 useEffect(()=>{
  const audio=document.getElementById('ysfm-podcast-audio') as HTMLAudioElement|null
  if(!audio)return
  const read=(key:string,fallback:any)=>{try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback}}
  const restore=()=>{const t=read('ysfm-podcast-current-v1',null);if(t?.audioUrl){setTrack(t);if(audio.src!==t.audioUrl)audio.src=t.audioUrl}setQueue(read('ysfm-podcast-queue-v1',[]))}
  restore()
  const onPlay=()=>setPlaying(true),onPause=()=>setPlaying(false),onTime=()=>setProgress(audio.currentTime),onMeta=()=>setDuration(Number.isFinite(audio.duration)?audio.duration:0)
  const onTrack=(event:Event)=>{const t=(event as CustomEvent<Track>).detail;if(t?.audioUrl){setTrack(t);setProgress(0);setDuration(0)}}
  const onEnded=()=>{const prefs=read('ysfm-settings-v1',{});if(prefs.podcastSleepTimer==='end')return;const q=read('ysfm-podcast-queue-v1',[]) as Track[];const now=read('ysfm-podcast-current-v1',null);const i=q.findIndex(x=>x.audioUrl===now?.audioUrl);const next=q[i+1];if(prefs.podcastAutoPlayNext===true&&next){localStorage.setItem('ysfm-podcast-current-v1',JSON.stringify(next));setTrack(next);setProgress(0);audio.src=next.audioUrl;audio.load();void audio.play().catch(()=>setPlaying(false))}}
  const onStorage=()=>restore()
  const onClose=()=>{audio.pause();audio.removeAttribute('src');audio.load();localStorage.removeItem('ysfm-podcast-current-v1');setTrack(null);setPlaying(false);setProgress(0);setDuration(0)}
  audio.addEventListener('play',onPlay);audio.addEventListener('pause',onPause);audio.addEventListener('timeupdate',onTime);audio.addEventListener('loadedmetadata',onMeta);audio.addEventListener('ended',onEnded)
  window.addEventListener('ysfm-podcast-playback',onTrack);window.addEventListener('storage',onStorage);window.addEventListener('ysfm-podcast-close',onClose)
  return()=>{audio.removeEventListener('play',onPlay);audio.removeEventListener('pause',onPause);audio.removeEventListener('timeupdate',onTime);audio.removeEventListener('loadedmetadata',onMeta);audio.removeEventListener('ended',onEnded);window.removeEventListener('ysfm-podcast-playback',onTrack);window.removeEventListener('storage',onStorage);window.removeEventListener('ysfm-podcast-close',onClose)}
 },[])
 const toggle=()=>{const a=document.getElementById('ysfm-podcast-audio') as HTMLAudioElement|null;if(!a)return;if(a.paused)void a.play().catch(()=>{});else a.pause()}
 const seek=(value:number)=>{const a=document.getElementById('ysfm-podcast-audio') as HTMLAudioElement|null;if(a){a.currentTime=value;setProgress(value)}}
 const close=()=>window.dispatchEvent(new Event('ysfm-podcast-close'))
 const fmt=(v:number)=>Math.floor((v||0)/60)+':'+String(Math.floor((v||0)%60)).padStart(2,'0')
 if(!track)return null
 return <section className="fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] left-1/2 z-[80] w-[min(96vw,46rem)] -translate-x-1/2 rounded-[1.4rem] border border-violet-300/35 bg-[linear-gradient(145deg,rgba(37,27,68,.98),rgba(7,11,22,.98))] p-3 text-white shadow-[0_22px_70px_rgba(0,0,0,.72),inset_0_1px_0_rgba(255,255,255,.16)] backdrop-blur-2xl">
  <div className="flex items-center gap-3"><div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-violet-300/10">{track.artworkUrl?<img src={track.artworkUrl} alt="" className="size-full object-cover" loading="eager"/>:<Headphones className="size-6 text-violet-200"/>}</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{track.title}</p><p className="truncate text-[11px] text-violet-100/70">{track.showName||'Podcast'} · {playing?'Now playing':'Paused'}</p></div><button onClick={toggle} aria-label={playing?'Pause podcast':'Play podcast'} className="flex size-11 shrink-0 items-center justify-center rounded-full bg-violet-200 text-slate-950 shadow-lg">{playing?<Pause className="size-5"/>:<Play className="size-5"/>}</button><button onClick={close} aria-label="Exit podcast player" title="Exit player" className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-rose-300/20 bg-rose-400/10 text-rose-200"><X className="size-5"/></button></div>
  <div className="mt-2 flex items-center gap-2 text-[10px] text-zinc-400"><span>{fmt(progress)}</span><input aria-label="Podcast progress" type="range" min="0" max={duration||0} value={Math.min(progress,duration||0)} onChange={e=>seek(Number(e.target.value))} className="h-1 min-w-0 flex-1 accent-violet-300"/><span>{fmt(duration)}</span></div>
 </section>
}
