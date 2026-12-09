'use client'

import {useEffect} from 'react'

type SavedTrack={audioUrl:string;title:string;published?:string;duration?:string}
export function PodcastPlaybackManager(){
 useEffect(()=>{
  const audio=document.getElementById('ysfm-podcast-audio') as HTMLAudioElement|null
  if(!audio)return
  let sleepTimeout:ReturnType<typeof setTimeout>|null=null
  let fadeInterval:ReturnType<typeof setInterval>|null=null
  const read=(key:string,fallback:any)=>{try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback}}
  const savePosition=()=>{const track=read('ysfm-podcast-current-v1',null);const prefs=read('ysfm-settings-v1',{});if(!track?.audioUrl||prefs.podcastAutoResume===false)return;const positions=read('ysfm-podcast-resume-v1',{});positions[track.audioUrl]=audio.currentTime;localStorage.setItem('ysfm-podcast-resume-v1',JSON.stringify(positions))}
  const restorePosition=()=>{const track=read('ysfm-podcast-current-v1',null);const prefs=read('ysfm-settings-v1',{});if(!track?.audioUrl||prefs.podcastAutoResume===false)return;const positions=read('ysfm-podcast-resume-v1',{});const point=Number(positions[track.audioUrl]||0);if(point>5&&Number.isFinite(audio.duration)&&point<audio.duration-5)audio.currentTime=point}
  const stopTimer=()=>{if(sleepTimeout)clearTimeout(sleepTimeout);if(fadeInterval)clearInterval(fadeInterval);sleepTimeout=null;fadeInterval=null}
  const startTimer=()=>{if(sleepTimeout||fadeInterval)return;const choice=String(read('ysfm-settings-v1',{}).podcastSleepTimer||'off');if(!['15','30','60'].includes(choice))return;const duration=Number(choice)*60000;sleepTimeout=setTimeout(()=>{const start=Date.now();const initial=audio.volume;fadeInterval=setInterval(()=>{const ratio=Math.min(1,(Date.now()-start)/10000);audio.volume=Math.max(0,initial*(1-ratio));if(ratio>=1){stopTimer();audio.pause();audio.volume=1}},200)},Math.max(0,duration-10000))}
  const onEnded=()=>{const prefs=read('ysfm-settings-v1',{});if(prefs.podcastSleepTimer==='end'){stopTimer();audio.pause();return}if(prefs.podcastAutoPlayNext!==true)return;const track=read('ysfm-podcast-current-v1',null);const queue=read('ysfm-podcast-queue-v1',[]) as SavedTrack[];const index=queue.findIndex(x=>x.audioUrl===track?.audioUrl);const next=queue[index+1];if(!next)return;localStorage.setItem('ysfm-podcast-current-v1',JSON.stringify(next));audio.src=next.audioUrl;audio.load();void audio.play().catch(()=>{})}
  const changeTrack=(direction:number)=>{const track=read('ysfm-podcast-current-v1',null);const queue=read('ysfm-podcast-queue-v1',[]) as SavedTrack[];const index=queue.findIndex(x=>x.audioUrl===track?.audioUrl);if(direction<0&&audio.currentTime>5){audio.currentTime=0;return}const next=queue[index+direction];if(!next)return;localStorage.setItem('ysfm-podcast-current-v1',JSON.stringify(next));audio.src=next.audioUrl;audio.load();void audio.play().catch(()=>{})}
  const nextTrack=()=>changeTrack(1)
  const previousTrack=()=>changeTrack(-1)
  const rewind=()=>{audio.currentTime=Math.max(0,audio.currentTime-15)}
  const forward=()=>{audio.currentTime=Math.min(Number.isFinite(audio.duration)?audio.duration:Infinity,audio.currentTime+30)}
  audio.addEventListener('timeupdate',savePosition)
  audio.addEventListener('loadedmetadata',restorePosition)
  audio.addEventListener('play',startTimer)
  audio.addEventListener('ended',onEnded)
  window.addEventListener('ysfm-car-next-track',nextTrack)
  window.addEventListener('ysfm-car-previous-track',previousTrack)
  window.addEventListener('ysfm-car-rewind',rewind)
  window.addEventListener('ysfm-car-forward',forward)
  return()=>{audio.removeEventListener('timeupdate',savePosition);audio.removeEventListener('loadedmetadata',restorePosition);audio.removeEventListener('play',startTimer);audio.removeEventListener('ended',onEnded);window.removeEventListener('ysfm-car-next-track',nextTrack);window.removeEventListener('ysfm-car-previous-track',previousTrack);window.removeEventListener('ysfm-car-rewind',rewind);window.removeEventListener('ysfm-car-forward',forward);stopTimer()}
 },[])
 return null
}
