'use client'
import {useState,useEffect} from 'react'
import useSWR from 'swr'
import {X} from 'lucide-react'
import {DiscoverNews} from '@/components/station/discover-news' 
import {CommunityFeed} from '@/components/station/community-feed'
type BannerData={enabled:boolean;banners:string[]}
const fetcher=(url:string)=>fetch(url,{cache:'no-store'}).then(r=>r.json() as Promise<BannerData>)
export default function Home(){const {data}=useSWR('/api/screen-banner',fetcher,{refreshInterval:15000});const [closed,setClosed]=useState(false);useEffect(()=>{if('serviceWorker' in navigator){navigator.serviceWorker.register('/sw.js').catch(()=>{})}},[]);const banners=data?.banners??[];const show=!!data?.enabled&&banners.length>0&&!closed
return <main className="mx-auto min-h-[45vh] max-w-3xl px-4 pt-5 pb-40"><div className="flex items-center gap-3"><img src="/ys-fm-logo.svg" alt="YS FM" className="size-16 rounded-full"/><div><h1 className="text-2xl font-bold">YS FM <span className="text-primary">107.1</span></h1><p className="text-sm text-muted-foreground">YOUR HOME OF ROMANTIC MUSIC</p></div></div><DiscoverNews/><CommunityFeed/>{show&&<div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 p-3 sm:p-6"><div className="relative max-h-[92dvh] w-full max-w-xl overflow-hidden rounded-3xl bg-black shadow-2xl"><button onClick={()=>setClosed(true)} aria-label="Close promotion" className="absolute right-3 top-3 z-10 flex size-12 items-center justify-center rounded-full bg-black/75 text-white"><X className="size-7"/></button><img src={banners[0]} alt="Promotion banner" className="max-h-[88dvh] w-full object-contain"/></div></div>}</main>}
