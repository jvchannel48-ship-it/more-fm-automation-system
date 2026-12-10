'use client'

import {useEffect} from 'react'

export default function MediaError({error,reset}:{error:Error&{digest?:string};reset:()=>void}){
 useEffect(()=>{console.error('[YS FM] Media Feed failed to load',error)},[error])
 return <main className="flex min-h-[65dvh] items-center justify-center px-5 py-12 text-white"><section className="w-full max-w-md rounded-3xl border border-white/10 bg-zinc-950 p-6 text-center shadow-2xl"><div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-300"><span className="text-2xl">!</span></div><h1 className="mt-4 text-xl font-bold">Media Feed couldn’t load</h1><p className="mt-2 text-sm leading-6 text-zinc-400">Something went wrong while opening this page. Your downloaded podcasts and saved offline files are not affected.</p><div className="mt-6 flex justify-center gap-3"><button onClick={()=>reset()} className="rounded-xl bg-white px-5 py-3 text-sm font-bold text-black">Try again</button><button onClick={()=>location.assign('/')} className="rounded-xl border border-white/15 px-5 py-3 text-sm font-semibold text-white">Home</button></div></section></main>
}
