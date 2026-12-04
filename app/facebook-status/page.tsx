'use client'
import {useEffect,useState} from 'react'
import Link from 'next/link'
import {ArrowLeft,Facebook,RefreshCw,Unplug,CheckCircle2,AlertCircle} from 'lucide-react'
type Status={connected:boolean;pageName?:string;pageId?:string;enabled:boolean;intervalMinutes:number;lastPostedAt:number;lastPostId?:string;lastError?:string;pendingPages:{id:string;name:string}[]}
export default function FacebookStatusPage(){
 const [s,setS]=useState<Status|null>(null);const [error,setError]=useState('');const [busy,setBusy]=useState(false)
 const load=async()=>{const r=await fetch('/api/facebook/status',{cache:'no-store'});const d=await r.json();if(!r.ok){setError(d.error||'Admin login required');return}setS(d)}
 useEffect(()=>{void load();const p=new URLSearchParams(location.search);if(p.get('error'))setError(p.get('error')!);},[])
 const action=async(url:string,method:string,body?:unknown)=>{setBusy(true);setError('');try{const r=await fetch(url,{method,headers:{'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});const d=await r.json();if(!r.ok)throw new Error(d.error||'Request failed');await load()}catch(e){setError(e instanceof Error?e.message:'Request failed')}finally{setBusy(false)}}
 return <main className="mx-auto min-h-screen max-w-3xl space-y-5 px-4 pb-40 pt-6 text-white">
 <Link href="/" className="inline-flex items-center gap-2 text-sm text-white/70"><ArrowLeft className="size-4"/> Back to YS FM</Link>
 <header className="flex items-center gap-3"><div className="rounded-2xl bg-[#1877F2] p-3"><Facebook className="size-7"/></div><div><h1 className="text-2xl font-bold">Facebook Page Status</h1><p className="text-sm text-white/60">YS FM 107.1 automatic music posts</p></div></header>
 {error&&<p className="rounded-xl border border-red-400/30 bg-red-950/40 p-3 text-sm text-red-200">{error}</p>}
 {!s?<p className="text-white/60">Loading Facebook status…</p>:<>
 <section className="space-y-3 rounded-2xl border border-white/10 bg-white/5 p-4">
 <div className="flex items-center justify-between gap-3"><div><p className="text-xs uppercase tracking-wider text-white/50">Connection status</p><p className="mt-1 text-lg font-semibold">{s.connected?s.pageName||'Facebook Page connected':'Not connected'}</p></div>{s.connected?<CheckCircle2 className="size-7 text-green-400"/>:<AlertCircle className="size-7 text-amber-400"/>}</div>
 {s.connected?<><p className="text-xs text-white/50">Page ID: {s.pageId}</p><div className="flex flex-wrap gap-2"><button disabled={busy} onClick={()=>void action('/api/facebook/status','DELETE')} className="rounded-xl border border-red-400/30 px-4 py-2 text-sm text-red-200">Disconnect Page</button></div></>:<a href="/api/facebook/connect" className="inline-flex items-center gap-2 rounded-xl bg-[#1877F2] px-4 py-3 font-semibold"><Facebook className="size-4"/> Connect Facebook Page</a>}
 {s.pendingPages.length>0&&<div className="space-y-2 border-t border-white/10 pt-3"><p className="font-semibold">Choose your Facebook Page</p>{s.pendingPages.map(p=><button key={p.id} disabled={busy} onClick={()=>void action('/api/facebook/status','POST',{action:'selectPage',pageId:p.id})} className="block w-full rounded-xl border border-white/15 p-3 text-left hover:bg-white/10">{p.name}</button>)}</div>}
 </section>
 <section className="space-y-4 rounded-2xl border border-white/10 bg-white/5 p-4">
 <h2 className="text-lg font-semibold">Automatic posting schedule</h2><label className="flex items-center justify-between gap-3"><span><span className="block font-medium">24/7 Auto Post</span><span className="text-xs text-white/50">Runs continuously while enabled and connected</span></span><input type="checkbox" checked={s.enabled} disabled={!s.connected||busy} onChange={e=>void action('/api/facebook/status','POST',{action:'settings',enabled:e.target.checked,intervalMinutes:s.intervalMinutes})} className="size-5 accent-blue-500"/></label>
 <label className="block space-y-2"><span className="text-sm text-white/70">Post interval</span><select value={s.intervalMinutes} disabled={!s.connected||busy} onChange={e=>void action('/api/facebook/status','POST',{action:'settings',enabled:s.enabled,intervalMinutes:Number(e.target.value)})} className="w-full rounded-xl border border-white/15 bg-zinc-900 p-3"><option value={15}>Every 15 minutes</option><option value={30}>Every 30 minutes</option><option value={60}>Every 1 hour</option><option value={120}>Every 2 hours</option><option value={240}>Every 4 hours</option></select></label>
 <p className="text-xs text-white/50">Posts include the currently playing music title, artist, and a YouTube link. The same track will not be posted twice.</p>
 <div className="border-t border-white/10 pt-3 text-sm"><p>Last successful post: {s.lastPostedAt?new Date(s.lastPostedAt).toLocaleString():'None yet'}</p>{s.lastPostId&&<p className="mt-1 text-xs text-white/50">Post ID: {s.lastPostId}</p>}{s.lastError&&<p className="mt-2 text-red-300">Last error: {s.lastError}</p>}</div>
 <button disabled={busy} onClick={()=>void load()} className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-3 py-2 text-sm"><RefreshCw className="size-4"/> Refresh status</button>
 </section></>}
 </main>
}
