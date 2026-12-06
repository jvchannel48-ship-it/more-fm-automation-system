'use client'

import {useState} from 'react'
import {ArrowLeft,ChevronDown,Headphones,Play,Radio,Search,Tv} from 'lucide-react'
import Link from 'next/link'

type Show={id:string;name:string;network:string;description:string;category:string;url:string;episodes:string[]}
const shows:Show[]=[
 {id:'papa-dudut',name:'Papa Dudut Stories',network:'Barangay LS 97.1 · GMA Network',description:'Tagalog love, life and real-life listener stories narrated by Papa Dudut.',category:'Stories & Drama',url:'https://podcasts.apple.com/ph/podcast/barangay-love-stories/id1101180313',episodes:['Latest Barangay Love Stories episodes','EP 826: Blessing in Disguise','EP 825: Human Calculator','EP 824: Mothers Know Best']},
 {id:'mmk',name:'Maalaala Mo Kaya (MMK)',network:'ABS-CBN',description:'Inspirational Filipino real-life stories. Full episodes are available through official ABS-CBN platforms.',category:'Drama & Real Stories',url:'https://www.iwanttfc.com/',episodes:['MMK latest episodes on iWantTFC','MMK official full-episode collection','MMK stories on ABS-CBN Entertainment']},
 {id:'rated-korina',name:'Rated Korina',network:'TV5',description:'Features, people, culture and stories about Filipino life with Korina Sanchez.',category:'Features & Documentary',url:'https://www.tv5.com.ph/shows/rated-korina',episodes:['Latest Rated Korina features','People and culture stories','Watch official clips and episodes']},
 {id:'tv-patrol',name:'TV Patrol',network:'ABS-CBN · TeleRadyo',description:'Daily Philippine news broadcast available as an on-demand audio playlist.',category:'News & Current Affairs',url:'https://omny.fm/shows/tv-patrol/playlists/podcast',episodes:['Latest TV Patrol full audio bulletin','Previous daily news episodes','Browse the complete TV Patrol playlist']}
]
export default function PodcastsPage(){
 const [selected,setSelected]=useState('papa-dudut')
 const [search,setSearch]=useState('')
 const filtered=shows.filter(s=>(s.name+' '+s.network+' '+s.category).toLowerCase().includes(search.toLowerCase()))
 const active=shows.find(s=>s.id===selected)
 return <main className="mx-auto min-h-screen max-w-3xl space-y-5 px-4 pb-44 pt-5">
  <div className="flex items-center justify-between"><Link href="/" className="inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm"><ArrowLeft className="size-4"/> Home</Link><span className="rounded-full border px-3 py-1 text-xs text-muted-foreground">On-Demand</span></div>
  <header className="rounded-3xl border bg-gradient-to-br from-violet-950/70 to-zinc-950 p-5"><div className="flex items-center gap-3"><div className="flex size-14 items-center justify-center rounded-2xl bg-violet-400/15"><Headphones className="size-8 text-violet-200"/></div><div><p className="text-xs font-semibold uppercase tracking-[.2em] text-violet-200">YS FM 107.1</p><h1 className="text-3xl font-black">Podcasts</h1></div></div><p className="mt-3 text-sm text-zinc-300">Stories, drama, news and Filipino programs. Choose a show to open its episode playlist.</p></header>
  <div className="relative"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search podcasts and programs..." className="w-full rounded-xl border bg-background py-3 pl-10 pr-3"/></div>
  <section className="space-y-3"><h2 className="text-lg font-bold">Featured playlists</h2>{filtered.map((show,index)=><article key={show.id} className="overflow-hidden rounded-2xl border bg-card"><button onClick={()=>setSelected(selected===show.id?'':show.id)} className="flex w-full items-center gap-3 p-4 text-left"><div className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">{show.id==='tv-patrol'?<Radio className="size-7"/>:show.id==='rated-korina'||show.id==='mmk'?<Tv className="size-7"/>:<Headphones className="size-7"/>}</div><div className="min-w-0 flex-1"><p className="font-bold">{show.name}</p><p className="mt-1 truncate text-xs text-muted-foreground">{show.network} · {show.category}</p></div><ChevronDown className={'size-5 transition-transform '+(selected===show.id?'rotate-180':'')}/></button>{selected===show.id&&<div className="border-t border-white/10 p-4"><p className="text-sm text-muted-foreground">{show.description}</p><div className="mt-3 space-y-2">{show.episodes.map((episode,i)=><div key={episode} className="flex items-center gap-3 rounded-xl bg-muted/50 p-3"><Play className="size-4 shrink-0 text-primary"/><p className="flex-1 text-sm">{episode}</p><span className="text-[10px] text-muted-foreground">Playlist</span></div>)}</div><a href={show.url} target="_blank" rel="noreferrer" className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground"><Play className="size-4"/> Open official playlist</a></div>}</article>)}</section>
  <p className="text-center text-xs leading-5 text-muted-foreground">Episodes are played on the broadcaster's official podcast or streaming service. Availability, playback and rewind controls depend on that service.</p>
 </main>
}
