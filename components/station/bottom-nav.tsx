'use client'
import Link from 'next/link'
import {useEffect,useState} from 'react'
import {usePathname} from 'next/navigation'
import {Music2,Podcast,Settings,Download} from 'lucide-react'
type Key='home'|'midioke'|'podcasts'|'downloads'|'settings'
type Setting={enabled:boolean;notFound:boolean}
type Config=Record<Key,Setting>
const defaults:Config={home:{enabled:true,notFound:false},midioke:{enabled:true,notFound:false},podcasts:{enabled:true,notFound:false},downloads:{enabled:true,notFound:false},settings:{enabled:true,notFound:false}}
const items:{key:Key;label:string;href:string;Icon:any}[]=[{key:'midioke',label:'MidiOke',href:'/midioke',Icon:Music2},{key:'podcasts',label:'Podcasts',href:'/podcasts',Icon:Podcast},{key:'downloads',label:'Downloads',href:'/downloads',Icon:Download},{key:'settings',label:'Settings',href:'/settings',Icon:Settings}]
export function BottomNav(){const pathname=usePathname();const [config,setConfig]=useState<Config>(defaults);useEffect(()=>{fetch('/api/navigation',{cache:'no-store'}).then(r=>r.json()).then(d=>setConfig({...defaults,...d})).catch(()=>{})},[]);const visible=items.filter(item=>config[item.key]?.enabled!==false);return <nav className="fixed bottom-0 inset-x-0 z-40 border-t border-white/10 bg-black/95 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]"><div className="mx-auto grid max-w-3xl items-end px-1 py-1 text-[10px]" style={{gridTemplateColumns:`repeat(${Math.max(1,visible.length)},minmax(0,1fr))`}}>{visible.map(({key,label,href,Icon})=><Link key={key} href={config[key]?.notFound?`/nav-disabled/${key}`:href} prefetch={true} className={"flex min-h-12 touch-manipulation select-none flex-col items-center justify-center gap-1 rounded-xl border border-white/5 py-2 shadow-[0_3px_0_rgba(255,255,255,.08)] transition-all active:translate-y-0.5 active:shadow-none "+(pathname===href||pathname.startsWith(href+"/")?"bg-gradient-to-b from-cyan-300/20 to-blue-950/40 text-cyan-100":"bg-gradient-to-b from-white/[.06] to-black/40 text-zinc-300 hover:text-white")}><Icon className="size-5"/>{label}</Link>)}</div></nav>}
