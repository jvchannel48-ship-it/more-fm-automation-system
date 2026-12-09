'use client'
import {useEffect} from 'react'

type WakeLockHandle={release:()=>Promise<void>}
type WakeLockNavigator=Navigator & {wakeLock?:{request:(type:'screen')=>Promise<WakeLockHandle>}}

export function StayAwakeManager(){
 useEffect(()=>{
  let lock:WakeLockHandle|null=null
  let pending=false
  let stopped=false
  const release=()=>{const current=lock;lock=null;if(current)void current.release().catch(()=>{})}
  const shouldStayAwake=()=>{
   let enabled=false
   try{enabled=JSON.parse(localStorage.getItem('ysfm-settings-v1')||'{}').stayAwake===true}catch{}
   return enabled&&Array.from(document.querySelectorAll('audio,video')).some(media=>!media.paused&&!media.ended)
  }
  const sync=async()=>{
   if(stopped)return
   if(!shouldStayAwake()||document.visibilityState!=='visible'){release();return}
   const api=(navigator as WakeLockNavigator).wakeLock
   if(!api||lock||pending)return
   pending=true
   try{const next=await api.request('screen');if(stopped||document.visibilityState!=='visible'||!shouldStayAwake())await next.release().catch(()=>{});else lock=next}
   catch{}finally{pending=false}
  }
  const onMedia=()=>{void sync()}
  const onVisibility=()=>{void sync()}
  const onSettings=()=>{void sync()}
  document.addEventListener('play',onMedia,true)
  document.addEventListener('pause',onMedia,true)
  document.addEventListener('ended',onMedia,true)
  document.addEventListener('visibilitychange',onVisibility)
  window.addEventListener('ysfm-settings-updated',onSettings)
  window.addEventListener('storage',onSettings)
  const observer=new MutationObserver(()=>{void sync()})
  observer.observe(document.documentElement,{childList:true,subtree:true})
  void sync()
  return()=>{stopped=true;release();observer.disconnect();document.removeEventListener('play',onMedia,true);document.removeEventListener('pause',onMedia,true);document.removeEventListener('ended',onMedia,true);document.removeEventListener('visibilitychange',onVisibility);window.removeEventListener('ysfm-settings-updated',onSettings);window.removeEventListener('storage',onSettings)}
 },[])
 return null
}
