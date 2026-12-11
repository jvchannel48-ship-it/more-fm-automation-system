'use client'

import {useEffect,useState} from 'react'
import {Pause,Play,SkipBack,SkipForward,Podcast,X} from 'lucide-react'

type SavedTrack={audioUrl:string;title:string;published?:string;duration?:string;showName?:string;showId?:string;artworkUrl?:string;offline?:boolean}
const read=(key:string,fallback:any)=>{try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback}}
const format=(value:number)=>{if(!Number.isFinite(value)||value<0)return '0:00';return Math.floor(value/60)+':'+String(Math.floor(value%60)).padStart(2,'0')}

export function PodcastPlaybackManager(){
 const [track,setTrack]=useState<SavedTrack|null>(null)
 const [playing,setPlaying]=useState(false)
 const [progress,setProgress]=useState(0)
 const [duration,setDuration]=useState(0)
 const [skip,setSkip]=useState(30)
 const [dismissed,setDismissed]=useState(false)
 useEffect(()=>{
  const audio=document.getElementById('ysfm-podcast-audio') as HTMLAudioElement|null
  if(!audio)return
  let sleepTimeout:ReturnType<typeof setTimeout>|null=null
  let fadeInterval:ReturnType<typeof setInterval>|null=null
  const syncTrack=()=>{const saved=read('ysfm-podcast-current-v1',null);if(saved?.offline&&(!audio.src||audio.src!==saved.audioUrl)){localStorage.removeItem('ysfm-podcast-current-v1');setTrack(null)}else setTrack(saved);const prefs=read('ysfm-settings-v1',{});setSkip(prefs.podcastSkipSeconds==='15'?15:30)}
  const sync=()=>{syncTrack();setPlaying(!audio.paused&&!audio.ended);setProgress(Number.isFinite(audio.currentTime)?audio.currentTime:0);setDuration(Number.isFinite(audio.duration)?audio.duration:0)}
  const savePosition=()=>{setProgress(Number.isFinite(audio.currentTime)?audio.currentTime:0);const current=read('ysfm-podcast-current-v1',null);const prefs=read('ysfm-settings-v1',{});if(!current?.audioUrl||prefs.podcastAutoResume===false)return;const positions=read('ysfm-podcast-resume-v1',{});positions[current.savedId||current.audioUrl]=audio.currentTime;localStorage.setItem('ysfm-podcast-resume-v1',JSON.stringify(positions))}
  const restorePosition=()=>{const current=read('ysfm-podcast-current-v1',null);const prefs=read('ysfm-settings-v1',{});if(!current?.audioUrl||prefs.podcastAutoResume===false)return;const positions=read('ysfm-podcast-resume-v1',{});const point=Number(positions[current.savedId||current.audioUrl]||positions[current.audioUrl]||0);if(point>5&&Number.isFinite(audio.duration)&&point<audio.duration-5)audio.currentTime=point;sync()}
  const stopTimer=()=>{if(sleepTimeout)clearTimeout(sleepTimeout);if(fadeInterval)clearInterval(fadeInterval);sleepTimeout=null;fadeInterval=null}
  const startTimer=()=>{if(sleepTimeout||fadeInterval)return;const choice=String(read('ysfm-settings-v1',{}).podcastSleepTimer||'off');if(!['15','30','60'].includes(choice))return;const timerDuration=Number(choice)*60000;sleepTimeout=setTimeout(()=>{const start=Date.now();const initial=audio.volume;fadeInterval=setInterval(()=>{const ratio=Math.min(1,(Date.now()-start)/10000);audio.volume=Math.max(0,initial*(1-ratio));if(ratio>=1){stopTimer();audio.pause();audio.volume=1}},200)},Math.max(0,timerDuration-10000))}
  const onPlay=()=>{setPlaying(true);startTimer()}
  const onPause=()=>{savePosition();setPlaying(false)}
  const dispatchTrack=()=>window.dispatchEvent(new Event('ysfm-podcast-playback'))
  const onEnded=()=>{const prefs=read('ysfm-settings-v1',{});if(prefs.podcastSleepTimer==='end'){stopTimer();audio.pause();return}if(prefs.podcastAutoPlayNext!==true)return;const current=read('ysfm-podcast-current-v1',null);const queue=read('ysfm-podcast-queue-v1',[]) as SavedTrack[];const index=queue.findIndex(x=>x.audioUrl===current?.audioUrl);const next=queue[index+1];if(!next)return;localStorage.setItem('ysfm-podcast-current-v1',JSON.stringify(next));audio.src=next.audioUrl;audio.load();dispatchTrack();void audio.play().catch(()=>{});syncTrack()}
  const changeTrack=(direction:number)=>{const current=read('ysfm-podcast-current-v1',null);const queue=read('ysfm-podcast-queue-v1',[]) as SavedTrack[];const index=queue.findIndex(x=>x.audioUrl===current?.audioUrl);if(direction<0&&audio.currentTime>5){audio.currentTime=0;return}const next=queue[index+direction];if(!next)return;localStorage.setItem('ysfm-podcast-current-v1',JSON.stringify(next));audio.src=next.audioUrl;audio.load();dispatchTrack();void audio.play().catch(()=>{});syncTrack()}
  const nextTrack=()=>changeTrack(1)
  const previousTrack=()=>changeTrack(-1)
  const rewind=()=>{audio.currentTime=Math.max(0,audio.currentTime-15)}
  const forward=()=>{audio.currentTime=Math.min(Number.isFinite(audio.duration)?audio.duration:Infinity,audio.currentTime+30)}
  syncTrack();sync()
  audio.addEventListener('timeupdate',savePosition);audio.addEventListener('pause',onPause);window.addEventListener('pagehide',savePosition);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')savePosition()});audio.addEventListener('loadedmetadata',restorePosition);audio.addEventListener('durationchange',sync);audio.addEventListener('play',onPlay);audio.addEventListener('pause',onPause);audio.addEventListener('ended',onEnded)
  const onPlaybackStart=()=>{setDismissed(false);sync()};window.addEventListener('ysfm-podcast-playback',onPlaybackStart);window.addEventListener('ysfm-settings-updated',syncTrack)
  window.addEventListener('ysfm-car-next-track',nextTrack);window.addEventListener('ysfm-car-previous-track',previousTrack);window.addEventListener('ysfm-car-rewind',rewind);window.addEventListener('ysfm-car-forward',forward)
  return()=>{audio.removeEventListener('timeupdate',savePosition);audio.removeEventListener('pause',onPause);window.removeEventListener('pagehide',savePosition);audio.removeEventListener('loadedmetadata',restorePosition);audio.removeEventListener('durationchange',sync);audio.removeEventListener('ended',onEnded);audio.removeEventListener('play',onPlay);audio.removeEventListener('pause',onPause);window.removeEventListener('ysfm-podcast-playback',onPlaybackStart);window.removeEventListener('ysfm-settings-updated',syncTrack);window.removeEventListener('ysfm-car-next-track',nextTrack);window.removeEventListener('ysfm-car-previous-track',previousTrack);window.removeEventListener('ysfm-car-rewind',rewind);window.removeEventListener('ysfm-car-forward',forward);stopTimer()}
 },[])
 const exitPlayer=()=>{const audio=document.getElementById('ysfm-podcast-audio') as HTMLAudioElement|null;if(audio){audio.pause();audio.removeAttribute('src');audio.load()}try{localStorage.removeItem('ysfm-podcast-current-v1');localStorage.removeItem('ysfm-podcast-queue-v1')}catch{};setPlaying(false);setProgress(0);setDuration(0);setTrack(null);setDismissed(true);window.dispatchEvent(new Event('ysfm-podcast-playback'))}
 const seek=(value:number)=>{const audio=document.getElementById('ysfm-podcast-audio') as HTMLAudioElement|null;if(!audio||!Number.isFinite(audio.duration))return;audio.currentTime=Math.max(0,Math.min(audio.duration,value));setProgress(audio.currentTime)}
 const toggle=()=>{const audio=document.getElementById('ysfm-podcast-audio') as HTMLAudioElement|null;if(!audio)return;if(audio.paused)void audio.play().catch(()=>{});else audio.pause()}
 const skipBy=(delta:number)=>{const audio=document.getElementById('ysfm-podcast-audio') as HTMLAudioElement|null;if(audio)seek(audio.currentTime+delta)}
 if(!track||dismissed)return null
 return <section className="fixed bottom-[calc(9rem+env(safe-area-inset-bottom))] left-1/2 z-[60] w-[min(94vw,44rem)] -translate-x-1/2 rounded-3xl border border-violet-300/30 bg-gradient-to-r from-zinc-950 via-indigo-950 to-zinc-950 p-3 text-white shadow-[0_20px_70px_rgba(0,0,0,.7)] backdrop-blur-2xl">
  <div className="flex items-center gap-3"><div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-violet-500/25 to-fuchsia-500/20 text-violet-100 shadow-inner">{track.artworkUrl?<img src={track.artworkUrl} alt="" loading="eager" decoding="async" className="size-full object-cover"/>:<Podcast className="size-6"/>}</div><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{track.title}</p><p className="truncate text-[11px] text-zinc-400">{track.showName||'YS FM Podcasts'} · {track.offline?'Offline':'Online'}</p></div><button onClick={exitPlayer} aria-label="Exit podcast player" title="Exit player and stop audio" className="rounded-xl border border-white/10 bg-white/[.06] p-2 shadow-[0_3px_0_rgba(255,255,255,.08)] active:translate-y-0.5 active:shadow-none"><X className="size-4"/></button><button onClick={()=>skipBy(-skip)} aria-label={'Back '+skip+' seconds'} className="rounded-xl border border-white/10 bg-white/[.06] p-2 shadow-[0_3px_0_rgba(255,255,255,.08)] active:translate-y-0.5 active:shadow-none"><SkipBack className="size-4"/></button><button onClick={toggle} aria-label={playing?'Pause podcast':'Play podcast'} className="flex size-11 shrink-0 items-center justify-center rounded-full border border-white/30 bg-gradient-to-b from-violet-200 to-violet-400 text-zinc-950 shadow-[0_5px_0_rgba(109,40,217,.55),0_8px_18px_rgba(0,0,0,.35)] active:translate-y-1 active:shadow-none">{playing?<Pause className="size-5"/>:<Play className="size-5"/>}</button><button onClick={()=>skipBy(skip)} aria-label={'Forward '+skip+' seconds'} className="rounded-xl border border-white/10 bg-white/[.06] p-2 shadow-[0_3px_0_rgba(255,255,255,.08)] active:translate-y-0.5 active:shadow-none"><SkipForward className="size-4"/></button></div>
  <div className="mt-2 flex items-center gap-2"><button type="button" onClick={()=>skipBy(-60)} className="rounded-lg border border-white/15 px-2 py-1 text-[10px] font-bold">−1m</button><span className="w-10 text-[10px] tabular-nums text-zinc-300">{format(progress)}</span><input aria-label="Podcast playback position" type="range" min="0" max={Math.max(1,duration)} step="1" value={Math.min(progress,duration||0)} onChange={e=>seek(Number(e.target.value))} className="h-1.5 min-w-0 flex-1 accent-violet-300"/><span className="w-10 text-right text-[10px] tabular-nums text-zinc-300">{format(duration)}</span><button type="button" onClick={()=>skipBy(60)} className="rounded-lg border border-white/15 px-2 py-1 text-[10px] font-bold">+1m</button></div>
 </section>
}
