'use client'
import { useEffect, useState } from 'react'
import { RadioTower, Sparkles } from 'lucide-react'
function greetingInPhilippines(){
  const hour=Number(new Intl.DateTimeFormat('en-PH',{timeZone:'Asia/Manila',hour:'2-digit',hourCycle:'h23'}).format(new Date()))
  return hour<12?'Good morning':hour<18?'Good afternoon':'Good evening'
}
export function WelcomeSetup(){
  const [open,setOpen]=useState(false)
  const [greeting,setGreeting]=useState('Good day')
  useEffect(()=>{
    try{if(localStorage.getItem('home-radio-welcome-v1')!=='continued')setOpen(true)}catch{setOpen(true)}
    setGreeting(greetingInPhilippines())
  },[])
  if(!open)return null
  const continueIn=()=>{
    try{localStorage.setItem('home-radio-welcome-v1','continued')}catch{}
    setOpen(false)
  }
  return <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#020617]/90 p-4 backdrop-blur-md">
    <section role="dialog" aria-modal="true" aria-labelledby="welcome-title" className="relative w-full max-w-md overflow-hidden rounded-[2rem] border border-cyan-200/20 bg-gradient-to-br from-slate-950 via-slate-900 to-cyan-950 p-6 text-white shadow-[0_25px_100px_rgba(0,0,0,.65)]">
      <div className="pointer-events-none absolute -right-16 -top-16 size-52 rounded-full bg-cyan-300/15 blur-3xl"/>
      <div className="relative">
        <div className="flex items-center gap-3"><div className="flex size-14 items-center justify-center rounded-2xl border border-cyan-200/20 bg-cyan-300/10"><RadioTower className="size-7 text-cyan-200"/></div><div><p className="text-[10px] font-bold uppercase tracking-[.24em] text-cyan-200">Welcome to</p><p className="text-sm font-bold tracking-wide">HOME RADIO PHILIPPINES</p></div></div>
        <div className="mt-8 inline-flex items-center gap-2 rounded-full border border-cyan-200/20 bg-cyan-200/10 px-3 py-1.5 text-xs font-semibold text-cyan-100"><Sparkles className="size-3.5"/>{greeting}, Philippines!</div>
        <h1 id="welcome-title" className="mt-4 text-3xl font-black leading-tight">Hello! Nice to meet you.</h1>
        <p className="mt-3 text-sm leading-6 text-slate-300">Welcome aboard. I’m <strong className="text-white">MonoLabs</strong>, your new owner and developer. I’m here to make your listening experience better.</p>
        <div className="mt-6 rounded-2xl border border-white/10 bg-white/[.06] p-4"><p className="text-xs font-semibold uppercase tracking-wider text-cyan-200">Your space</p><p className="mt-1 text-sm text-slate-200">Relaxing radio, podcasts, online stations and MidiOke — all in one place.</p></div>
        <button onClick={continueIn} className="mt-6 w-full rounded-2xl bg-gradient-to-r from-cyan-300 to-sky-400 px-5 py-4 text-sm font-black tracking-wide text-slate-950 shadow-lg shadow-cyan-950/40 transition hover:brightness-110 active:scale-[.99]">Continue <span aria-hidden="true">→</span></button>
        <p className="mt-3 text-center text-[10px] text-slate-400">This welcome screen will not appear again on this device after you continue.</p>
      </div>
    </section>
  </div>
}
