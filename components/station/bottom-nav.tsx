'use client'
import Link from 'next/link'
import {useEffect,useState} from 'react'
import {Home,Info,Music2,Lightbulb,Activity,Clapperboard,Bot} from 'lucide-react'
import {AdminMenu} from './admin-menu'
type Key='home'|'midioke'|'daily-trivia'|'watch-free'|'create-ai'|'info'|'radio-status'
type Setting={enabled:boolean;notFound:boolean}
type Config=Record<Key,Setting>
const defaults:Config={'create-ai':{enabled:true,notFound:false},home:{enabled:true,notFound:false},midioke:{enabled:true,notFound:false},'daily-trivia':{enabled:true,notFound:false},'watch-free':{enabled:true,notFound:false},info:{enabled:true,notFound:false},'radio-status':{enabled:true,notFound:false}}
const items:{key:Key;label:string;href:string;Icon:any}[]=[{key:'home',label:'Home',href:'/',Icon:Home},{key:'midioke',label:'MidiOke',href:'/midioke',Icon:Music2},{key:'daily-trivia',label:'Daily Trivia',href:'/daily-trivia',Icon:Lightbulb},{key:'watch-free',label:'Watch Free',href:'/watch-now',Icon:Clapperboard},{key:'create-ai',label:'Create AI',href:'/create-ai',Icon:Bot},{key:'info',label:'Info',href:'/info',Icon:Info},{key:'radio-status',label:'Radio Status',href:'/radio-status',Icon:Activity}]
export function BottomNav(){const [config,setConfig]=useState<Config>(defaults);useEffect(()=>{fetch('/api/navigation',{cache:'no-store'}).then(r=>r.json()).then(d=>setConfig({...defaults,...d})).catch(()=>{})},[]);const visible=items.filter(item=>config[item.key]?.enabled!==false);return <><nav className="fixed bottom-0 inset-x-0 z-40 border-t border-white/10 bg-black/95 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]"><div className="mx-auto grid max-w-3xl items-center px-1 py-2 text-[10px]" style={{gridTemplateColumns:`repeat(${Math.max(1,visible.length)},minmax(0,1fr))`}}>{visible.map(({key,label,href,Icon})=><Link key={key} href={config[key]?.notFound?`/nav-disabled/${key}`:href} className="flex flex-col items-center gap-1 py-1"><Icon className="size-5"/>{label}</Link>)}</div></nav><div className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] right-3 z-50"><AdminMenu/></div></>}
