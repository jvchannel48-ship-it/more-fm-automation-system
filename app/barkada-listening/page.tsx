'use client'
import Script from 'next/script'
import {Suspense} from 'react'
import {useCallback,useEffect,useRef,useState} from 'react'
import {useSearchParams} from 'next/navigation'
import {Video,VideoOff,Mic,MicOff,Users,Share2,Radio,LogOut,Plus,Headphones} from 'lucide-react'

declare global { interface Window { LivekitClient?: any } }
type Member={id:string;name:string;video?:boolean}
function BarkadaListeningContent(){
 const params=useSearchParams()
 const roomRef=useRef<any>(null)
 const [roomName,setRoomName]=useState(params.get('room')||'')
 const [joined,setJoined]=useState(false),[connecting,setConnecting]=useState(false)
 const [members,setMembers]=useState<Member[]>([])
 const [videoOn,setVideoOn]=useState(true),[audioOn,setAudioOn]=useState(true)
 const [error,setError]=useState(''),[copied,setCopied]=useState(false),[sdkReady,setSdkReady]=useState(false)
 const [myName,setMyName]=useState('You')
 const refreshMembers=useCallback((room:any)=>{
   const list:Member[]=[]
   if(room?.localParticipant)list.push({id:room.localParticipant.identity,name:room.localParticipant.name||'You',video:room.localParticipant.isCameraEnabled})
   room?.remoteParticipants?.forEach((p:any)=>list.push({id:p.identity,name:p.name||'Listener',video:p.isCameraEnabled}))
   setMembers(list)
 },[])
 const join=async(name?:string)=>{
   const selected=(name||roomName).trim()
   if(!/^[a-zA-Z0-9_-]{3,64}$/.test(selected)){setError('Enter a room name using 3–64 letters, numbers, or hyphens.');return}
   if(!window.LivekitClient){setError('The video room service is still loading. Please try again.');return}
   setConnecting(true);setError('')
   try{
     const response=await fetch('/api/livekit/token',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({room:selected})})
     const data=await response.json()
     if(!response.ok)throw new Error(data.error||'Unable to join this room.')
     const room=new window.LivekitClient.Room({adaptiveStream:true,dynacast:true})
     roomRef.current=room
     const update=()=>refreshMembers(room)
     room.on(window.LivekitClient.RoomEvent.ParticipantConnected,update)
     room.on(window.LivekitClient.RoomEvent.ParticipantDisconnected,update)
     room.on(window.LivekitClient.RoomEvent.TrackPublished,update)
     room.on(window.LivekitClient.RoomEvent.TrackUnpublished,update)
     room.on(window.LivekitClient.RoomEvent.TrackSubscribed,(track:any,publication:any,participant:any)=>{
       if(track.kind==='video'){
         const el=track.attach()
         el.autoplay=true;el.playsInline=true;el.dataset.participant=participant.identity
         document.getElementById('barkada-video-'+participant.identity)?.replaceChildren(el)
       }else if(track.kind==='audio'){
         const el=track.attach() as HTMLAudioElement
         el.autoplay=true;el.dataset.participantAudio=participant.identity;el.dataset.ysfmOriginalVolume=String(el.volume);el.style.display='none'
         try{const prefs=JSON.parse(localStorage.getItem('ysfm-settings-v1')||'{}');if(prefs.nightVolumeLimiter===true)el.volume=Math.min(Number(el.dataset.ysfmOriginalVolume)||1,0.45)}catch{}
         document.body.appendChild(el)
       }
     })
     room.on(window.LivekitClient.RoomEvent.TrackUnsubscribed,(track:any)=>{track.detach().forEach((el:any)=>el.remove());update()})
     await room.connect(data.serverUrl,data.token)
     const carModeActive=localStorage.getItem('ysfm-car-mode-v1')==='true'
     await room.localParticipant.setMicrophoneEnabled(!carModeActive)
     const canVideo=room.remoteParticipants.size<5
     await room.localParticipant.setCameraEnabled(canVideo)
     setVideoOn(canVideo);setAudioOn(!carModeActive);setRoomName(selected);setJoined(true);refreshMembers(room)
     setMyName(data.displayName||'You')
   }catch(e){setError(e instanceof Error?e.message:'Unable to connect to the room.');roomRef.current?.disconnect();roomRef.current=null}
   finally{setConnecting(false)}
 }

 useEffect(()=>{const setMic=async(enabled:boolean)=>{const room=roomRef.current;if(!room?.localParticipant){setError('Join a Barkada Listening room first to use Car Mode push-to-talk.');return}try{await room.localParticipant.setMicrophoneEnabled(enabled);setAudioOn(enabled)}catch{setError('Microphone control failed. Check microphone permission and room connection.')}};const start=()=>{void setMic(true)};const end=()=>{void setMic(false)};const mode=(event:Event)=>{if((event as CustomEvent).detail?.enabled)void setMic(false)};window.addEventListener('ysfm-live-room-ptt-start',start);window.addEventListener('ysfm-live-room-ptt-end',end);window.addEventListener('ysfm-car-mode-change',mode);return()=>{window.removeEventListener('ysfm-live-room-ptt-start',start);window.removeEventListener('ysfm-live-room-ptt-end',end);window.removeEventListener('ysfm-car-mode-change',mode)}},[])
 const leave=async()=>{await roomRef.current?.disconnect();roomRef.current=null;setJoined(false);setMembers([])}
 useEffect(()=>{return()=>{roomRef.current?.disconnect()}},[])
 useEffect(()=>{if(params.get('room'))setRoomName(params.get('room')!)},[params])
 useEffect(()=>{const apply=()=>{let limited=false;try{limited=JSON.parse(localStorage.getItem('ysfm-settings-v1')||'{}').nightVolumeLimiter===true}catch{};document.querySelectorAll<HTMLAudioElement>('audio[data-participant-audio]').forEach(audio=>{const original=Number(audio.dataset.ysfmOriginalVolume||1);audio.volume=limited?Math.min(original,0.45):original})};apply();window.addEventListener('ysfm-settings-updated',apply);return()=>window.removeEventListener('ysfm-settings-updated',apply)},[])
 useEffect(()=>{
   if(!joined||!roomRef.current||!window.LivekitClient)return
   const room=roomRef.current
   const attach=(participant:any)=>{
     participant.videoTrackPublications?.forEach((publication:any)=>{
       const track=publication.track
       if(!track)return
       const target=document.getElementById('barkada-video-'+participant.identity)
       if(!target)return
       const video=track.attach()
       video.autoplay=true;video.playsInline=true;video.className='h-full w-full object-cover'
       target.replaceChildren(video)
     })
   }
   attach(room.localParticipant)
   room.remoteParticipants?.forEach((participant:any)=>attach(participant))
 },[joined,members])
 const share=async()=>{const url=new URL(window.location.href);url.searchParams.set('room',roomName);try{if(navigator.share)await navigator.share({title:'YS FM Barkada Listening Party',text:'Join my Barkada Listening room!',url:url.toString()});else{await navigator.clipboard.writeText(url.toString());setCopied(true);setTimeout(()=>setCopied(false),1800)}}catch{}}
 const toggleVideo=async()=>{const room=roomRef.current;if(!room)return;const enabled=!videoOn;const videoCount=members.filter(m=>m.video).length;if(enabled&&videoCount>=6){setError('All 6 video spaces are in use. You can still join as an audio listener.');return}await room.localParticipant.setCameraEnabled(enabled);setVideoOn(enabled);refreshMembers(room);if(!enabled){document.getElementById('barkada-video-'+room.localParticipant.identity)?.replaceChildren()}}
 const toggleAudio=async()=>{const room=roomRef.current;if(!room)return;await room.localParticipant.setMicrophoneEnabled(!audioOn);setAudioOn(!audioOn)}
 const videoMembers=members.filter(m=>m.video).slice(0,6)
 const audioMembers=members.filter(m=>!m.video)
 return <main className="mx-auto min-h-screen max-w-3xl px-4 pt-6 pb-44 text-white">
 <Script src="https://cdn.jsdelivr.net/npm/livekit-client/dist/livekit-client.umd.min.js" strategy="afterInteractive" onLoad={()=>setSdkReady(true)} onError={()=>setError('Unable to load the video room service.')}/>
 <header className="mb-5"><p className="text-xs font-bold uppercase tracking-[.2em] text-cyan-300">Social & Group Listening</p><h1 className="mt-1 text-3xl font-black">Barkada Listening Party</h1><p className="mt-1 text-sm text-white/60">Listen together, talk together, and share the moment.</p></header>
 {!joined?<section className="rounded-3xl border border-cyan-300/20 bg-gradient-to-br from-cyan-950/60 to-zinc-950 p-5">
 <div className="mb-4 flex items-center justify-between"><div className="flex items-center gap-2 font-bold"><Headphones className="text-cyan-300"/> Barkada Rooms</div><span className="rounded-full bg-white/10 px-3 py-1 text-xs">{sdkReady?'Ready to connect':'Loading room service'}</span></div>
 <label className="mb-2 block text-sm font-semibold" htmlFor="room-name">Room name</label><input id="room-name" value={roomName} onChange={e=>setRoomName(e.target.value)} placeholder="e.g. barkada-night" className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-3 outline-none focus:border-cyan-300"/>
 <div className="mt-3 grid grid-cols-2 gap-2"><button disabled={connecting||!sdkReady} onClick={()=>join()} className="flex items-center justify-center gap-2 rounded-xl bg-cyan-300 px-4 py-3 font-black text-slate-950 disabled:opacity-50"><Plus size={18}/>{connecting?'Connecting…':'Join Room'}</button><button onClick={()=>{const n='barkada-'+Math.random().toString(36).slice(2,8);setRoomName(n);void join(n)}} disabled={connecting||!sdkReady} className="rounded-xl border border-white/20 px-4 py-3 font-bold disabled:opacity-50">Create Room</button></div>
 <p className="mt-4 text-xs text-white/50">Sign in to join. Each room supports group audio, up to 6 video spaces, and additional audio listeners.</p>
 {error&&<p className="mt-3 rounded-xl bg-red-950/60 p-3 text-sm text-red-200">{error}</p>}
 </section>:<section className="space-y-4">
 <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 p-4"><div><p className="text-xs text-white/50">ROOM</p><h2 className="text-xl font-black">{roomName}</h2><p className="mt-1 flex items-center gap-1 text-sm text-cyan-200"><Users size={15}/>{members.length} people joined</p></div><button onClick={share} className="flex items-center gap-2 rounded-xl border border-white/20 px-3 py-2 text-sm font-bold"><Share2 size={16}/>{copied?'Copied':'Share Room'}</button></div>
 <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{Array.from({length:6},(_,i)=>{const m=videoMembers[i];return <div key={m?.id||i} className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-white/10 bg-zinc-900"><div id={m?'barkada-video-'+m.id:undefined} className="absolute inset-0 flex items-center justify-center">{m?<span className="text-3xl font-black text-cyan-200">{m.name.slice(0,1).toUpperCase()}</span>:<div className="text-center text-white/25"><Video size={26} className="mx-auto mb-2"/><span className="text-xs">Video space {i+1}</span></div>}</div>{m&&<span className="absolute bottom-2 left-2 rounded-lg bg-black/70 px-2 py-1 text-xs">{m.name}</span>}</div>})}</div>
 <div className="rounded-2xl border border-white/10 bg-white/5 p-4"><div className="flex items-center justify-between"><h3 className="font-bold">Audio listeners</h3><span className="text-sm text-cyan-200">{audioMembers.length} +</span></div><div className="mt-3 flex flex-wrap gap-2">{audioMembers.map(m=><span key={m.id} className="rounded-full bg-white/10 px-3 py-2 text-xs">{m.name}</span>)}{audioMembers.length===0&&<span className="text-xs text-white/40">More listeners can join with audio only.</span>}</div></div>
 <div className="grid grid-cols-2 gap-2"><button onClick={toggleAudio} className="flex items-center justify-center gap-2 rounded-xl border border-white/20 py-3 font-bold">{audioOn?<Mic size={18}/>:<MicOff size={18}/>} {audioOn?'Mute':'Unmute'}</button><button onClick={toggleVideo} className="flex items-center justify-center gap-2 rounded-xl border border-white/20 py-3 font-bold">{videoOn?<Video size={18}/>:<VideoOff size={18}/>} {videoOn?'Turn Video Off':'Turn Video On'}</button></div>
 <button onClick={()=>{window.dispatchEvent(new Event('ysfm-play-main-station'))}} className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-300 py-3 font-black text-slate-950"><Radio size={18}/> Connect to YS FM 107.1</button>
 <button onClick={leave} className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-400/40 py-3 font-bold text-red-200"><LogOut size={18}/> Leave Room</button>
 {error&&<p className="rounded-xl bg-red-950/60 p-3 text-sm text-red-200">{error}</p>}
 </section>}
 </main>
}


export default function BarkadaListeningPage(){
 return <Suspense fallback={<main className="mx-auto min-h-screen max-w-3xl px-4 pt-6 pb-44 text-white">Loading Barkada Listening Party…</main>}><BarkadaListeningContent/></Suspense>
}
