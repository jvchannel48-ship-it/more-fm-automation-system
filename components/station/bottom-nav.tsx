'use client'
import Link from 'next/link'
import {useEffect,useState} from 'react'
import {Home,Music2,Podcast,Settings,UserCircle} from 'lucide-react'
type Key='home'|'midioke'|'podcasts'|'settings'|'profile'
type Setting={enabled:boolean;notFound:boolean}
type Config=Record<Key,Setting>
const defaults:Config={home:{enabled:true,notFound:false},midioke:{enabled:true,notFound:false},podcasts:{enabled:true,notFound:false},settings:{enabled:true,notFound:false},profile:{enabled:true,notFound:false}}
const items:{key:Key;label:string;href:string;Icon:any}[]=[{key:'home',label:'Home',href:'/',Icon:Home},{key:'midioke',label:'MidiOke',href:'/midioke',Icon:Music2},{key:'podcasts',label:'Podcasts',href:'/podcasts',Icon:Podcast},{key:'settings',label:'Settings',href:'/settings',Icon:Settings},{key:'profile',label:'Profile',href:'/profile',Icon:UserCircle}]
export function BottomNav(){const [config,setConfig]=useState<Config>(defaults);useEffect(()=>{fetch('/api/navigation',{cache:'no-store'}).then(r=>r.json()).then(d=>setConfig({...defaults,...d})).catch(()=>{})},[]);const visible=items.filter(item=>item.key!=='home'&&config[item.key]?.enabled!==false);return <><nav className="fixed bottom-0 inset-x-0 z-40 border-t border-white/10 bg-black/95 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]"><div className="mx-auto grid max-w-3xl items-center px-1 py-2 text-[10px]" style={{gridTemplateColumns:`repeat(${Math.max(1,visible.length)},minmax(0,1fr))`}}>{visible.map(({key,label,href,Icon})=><Link key={key} href={config[key]?.notFound?`/nav-disabled/${key}`:href} className="flex flex-col items-center gap-1 py-1"><Icon className="size-5"/>{label}</Link>)}</div></nav></>}
