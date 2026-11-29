'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { NowResponse, Track } from '@/lib/types'

const PRELOAD_AHEAD_MS = 25000
const DRIFT_TOLERANCE_S = 4
type Slot = { el: HTMLAudioElement; uid: string | null; synced: boolean; retryAt: number; retries: number; ctx?:AudioContext; filters?:BiquadFilterNode[]; preamp?:GainNode; compressor?:DynamicsCompressorNode }
const clamp = (n:number) => Math.min(1, Math.max(0,n))
const curve = (n:number) => Math.sin(clamp(n) * Math.PI / 2)
function trackGain(track:Track, now:number) {
  const elapsed=(now-track.startAt)/1000, remaining=track.duration-elapsed
  return Math.min(track.fadeIn>0?curve(elapsed/track.fadeIn):1, track.fadeOut>0?curve(remaining/track.fadeOut):1)
}

export function useBroadcast(data:NowResponse|undefined, playing:boolean, volume:number) {
  const slots=useRef<Slot[]>([])
  const offset=useRef(0)
  const [state,setState]=useState({onAir:false,buffering:false})
  

  useEffect(()=>{ if(data) offset.current=data.serverTime-Date.now() },[data])


  const unlock=useCallback(()=>{
    if(slots.current.length)return
    slots.current=Array.from({length:3},()=>{const el=new Audio();el.preload='auto';const slot:Slot={el,uid:null,synced:false,retryAt:0,retries:0};try{const ac=new AudioContext(),src=ac.createMediaElementSource(el);let node:AudioNode=src;const bands=[100,200,400,800,1200,1600,2400,3200];slot.preamp=ac.createGain();src.connect(slot.preamp);let node:AudioNode=slot.preamp;slot.filters=bands.map((hz,i)=>{const f=ac.createBiquadFilter();f.type=i===0?'lowshelf':i===7?'highshelf':'peaking';f.frequency.value=hz;f.Q.value=1;node.connect(f);node=f;return f});slot.compressor=ac.createDynamicsCompressor();slot.compressor.threshold.value=-18;slot.compressor.knee.value=18;slot.compressor.ratio.value=3;slot.compressor.attack.value=0.012;slot.compressor.release.value=0.22;node.connect(slot.compressor);slot.compressor.connect(ac.destination);slot.ctx=ac;void ac.resume();const raw=localStorage.getItem('ysfm-tx-eq');if(raw){const vals=JSON.parse(raw);slot.filters.forEach((f,i)=>f.gain.value=Number(vals[i]||0))}slot.preamp.gain.value=Number(localStorage.getItem('ysfm-tx-preamp')||'1');slot.compressor.ratio.value=Number(localStorage.getItem('ysfm-tx-compression')||'3')}catch{}return slot})
  },[])

  useEffect(()=>{
    const tick=()=>{
      const now=Date.now()+offset.current, tracks=data?.tracks??[]
      const active=tracks.filter(t=>now>=t.startAt&&now<t.startAt+t.duration*1000)
      const upcoming=tracks.filter(t=>t.startAt>now&&t.startAt-now<PRELOAD_AHEAD_MS)
      const wanted=[...active,...upcoming].slice(0,slots.current.length), wantedIds=new Set(wanted.map(t=>t.uid))
      for(const slot of slots.current)if(slot.uid&&!wantedIds.has(slot.uid)){slot.el.pause();slot.el.removeAttribute('src');slot.uid=null;slot.synced=false}
      let buffering=false
      for(const track of wanted){
        let slot=slots.current.find(s=>s.uid===track.uid)
        if(!slot){slot=slots.current.find(s=>s.uid===null);if(!slot)continue;slot.uid=track.uid;slot.synced=false;slot.retryAt=0;slot.retries=0;slot.el.src=track.src;slot.el.load()}
        const el=slot.el,isActive=active.includes(track)
        if(!playing||!isActive){if(!el.paused)el.pause();continue}
        const expected=Math.max(0,(now-track.startAt)/1000)
        if(el.readyState>=1&&(!slot.synced||Math.abs(el.currentTime-expected)>DRIFT_TOLERANCE_S)){try{if(!el.duration||expected<el.duration-1)el.currentTime=expected;slot.synced=true}catch{}}
        if(el.readyState<3&&!el.ended)buffering=true
        if(slot.filters){try{const vals=JSON.parse(localStorage.getItem('ysfm-tx-eq')||'[0,0,0,0,0,0,0,0]');slot.filters.forEach((f,i)=>f.gain.value=Number(vals[i]||0));if(slot.preamp)slot.preamp.gain.value=Number(localStorage.getItem('ysfm-tx-preamp')||'1');if(slot.compressor)slot.compressor.ratio.value=Number(localStorage.getItem('ysfm-tx-compression')||'3')}catch{}}el.volume=clamp(trackGain(track,now)*volume)
        if(el.paused&&!el.ended&&now>=slot.retryAt){el.play().then(()=>{slot.retries=0}).catch(()=>{buffering=true;slot.retries++;slot.retryAt=now+Math.min(8000,1000*slot.retries);if(slot.retries>=3){try{el.load()}catch{};slot.retries=0;slot.retryAt=now+2500}})}
      }
      const onAir=active.length>0
      setState(prev=>{const next={onAir,buffering:playing&&(buffering||!onAir)};return prev.onAir===next.onAir&&prev.buffering===next.buffering?prev:next})
    }
    tick();const id=window.setInterval(tick,300);return()=>window.clearInterval(id)
  },[data,playing,volume])

  useEffect(()=>{
    if(!('mediaSession'in navigator)||!playing)return
    navigator.mediaSession.metadata=new MediaMetadata({title:'YS FM 107.1',artist:'YS FM 107.1 · THE BEST ONLINE RADIO MUSIC STATION IN BICOL',album:'YOUR HOME OF ROMANTIC MUSIC',artwork:[{src:'/ys-fm-logo.svg',sizes:'180x180',type:'image/svg+xml'}]})
  },[playing])

  useEffect(()=>()=>{for(const s of slots.current){s.el.pause();s.el.removeAttribute('src');try{void s.ctx?.close()}catch{}}slots.current=[]},[])
  return {...state,unlock}
}
