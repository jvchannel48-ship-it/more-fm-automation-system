'use client'
import Link from 'next/link'
import { Home, Music2, Podcast, RadioTower, Settings, ListMusic } from 'lucide-react'
const items=[
 {label:'Home',href:'/',Icon:Home},
 {label:'MidiOke',href:'/midioke',Icon:Music2},
 {label:'Podcast',href:'/podcasts',Icon:Podcast},
 {label:'Music',href:'/music',Icon:ListMusic},
 {label:'Online Radio',href:'/online-radio',Icon:RadioTower},
 {label:'Settings',href:'/settings',Icon:Settings},
]
export function BottomNav(){return <nav aria-label="Main navigation" className="fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-zinc-950/95 px-1 pt-1 text-white shadow-[0_-8px_30px_rgba(0,0,0,.4)] backdrop-blur-xl" style={{paddingBottom:'max(.35rem, env(safe-area-inset-bottom))'}}><div className="mx-auto grid max-w-3xl grid-cols-6 gap-1">{items.map(({label,href,Icon})=><Link key={href} href={href} className="flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-[10px] font-semibold text-zinc-300 transition hover:bg-white/10 hover:text-white"><Icon className="size-5"/><span className="truncate">{label}</span></Link>)}</div></nav>}
