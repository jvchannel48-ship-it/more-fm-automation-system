'use client'
import Link from 'next/link'
import {useEffect,useState} from 'react'
import {Music2,Podcast,Settings,UserCircle,MapPinned,Download,Users} from 'lucide-react'
type Key='home'|'midioke'|'podcasts'|'downloads'|'maps'|'barkada'|'settings'|'profile'
type Setting={enabled:boolean;notFound:boolean}
type Config=Record<Key,Setting>
const defaults:Config={home:{enabled:true,notFound:false},midioke:{enabled:true,notFound:false},podcasts:{enabled:true,notFound:false},downloads:{enabled:true,notFound:false},maps:{enabled:true,notFound:false},barkada:{enabled:true,notFound:false},settings:{enabled:true,notFound:false},profile:{enabled:true,notFound:false}}
const items:{key:Key;label:string;href:string;Icon:any}[]=[{key:'midioke',label:'MidiOke',href:'/midioke',Icon:Music2},{key:'podcasts',label:'Podcasts',href:'/podcasts',Icon:Podcast},{key:'downloads',label:'Downloads',href:'/downloads',Icon:Download},{key:'maps',label:'Maps',href:'/maps',Icon:MapPinned},{key:'barkada',label:'Barkada',href:'/barkada-listening',Icon:Users},{key:'settings',label:'Settings',href:'/settings',Icon:Settings},{key:'profile',label:'Profile',href:'/profile',Icon:UserCircle}]
export function BottomNav(){const [config,setConfig]=useState<Config>(defaults);useEffect(()=>{fetch('/api/navigation',{cache:'no-store'}).then(r=>r.json()).then(d=>setConfig({...defaults,...d})).catch(()=>{})},[]);const visible=items.filter(item=>config[item.key]?.enabled!==false);return <nav className="fixed bottom-0 inset-x-0 z-40 border-t border-white/10 bg-black/95 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]"><div className="mx-auto grid max-w-3xl items-end px-1 py-1 text-[10px]" style={{gridTemplateColumns:`repeat(${Math.max(1,visible.length)},minmax(0,1fr))`}}>{visible.map(({key,label,href,Icon})=><Link key={key} href={config[key]?.notFound?`/nav-disabled/${key}`:href} className="flex flex-col items-center gap-1 py-2"><Icon className="size-5"/>{label}</Link>)}</div></nav>}
