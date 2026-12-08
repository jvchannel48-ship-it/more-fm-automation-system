import { NextResponse } from 'next/server'
import { readJson, writeJson } from '@/lib/storage'
import { currentUser } from '@/lib/account-auth'

type Account = { id?:string; name:string; email?:string; hash:string; salt:string; createdAt:string; location?:string; points?:number; streak?:number; lastCheckinDate?:string; listenDate?:string; listenSeconds?:number; lastListenAt?:number; missionAwardedDate?:string }
const PATH='accounts/ysfm-users.json'
const dayKey=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Manila',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())
const yesterday=(key:string)=>{const d=new Date(key+'T12:00:00+08:00');d.setDate(d.getDate()-1);return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Manila',year:'numeric',month:'2-digit',day:'2-digit'}).format(d)}
export async function GET(){
 const user=await currentUser(); if(!user)return NextResponse.json({error:'Please log in.'},{status:401})
 const list=await readJson<Account[]>(PATH,[]);const a=list.find(x=>x.id===user.id);if(!a)return NextResponse.json({error:'Account not found.'},{status:404})
 const today=dayKey();const seconds=a.listenDate===today?Math.min(7200,a.listenSeconds||0):0
 const top=list.filter(x=>(x.location||'').toLowerCase()==='calamba').sort((x,y)=>(y.points||0)-(x.points||0)).slice(0,10).map((x,i)=>({rank:i+1,name:x.name,points:x.points||0}))
 return NextResponse.json({user:{name:a.name,location:a.location||'Calamba',points:a.points||0,streak:a.streak||0,checkedIn:a.lastCheckinDate===today,listenSeconds:seconds,missionComplete:(a.missionAwardedDate===today),leaderboard:top}}, {headers:{'Cache-Control':'no-store'}})
}
export async function POST(req:Request){
 const user=await currentUser();if(!user)return NextResponse.json({error:'Please log in.'},{status:401})
 const body=await req.json().catch(()=>({}));const action=body.action
 const list=await readJson<Account[]>(PATH,[]);const a=list.find(x=>x.id===user.id);if(!a)return NextResponse.json({error:'Account not found.'},{status:404})
 const today=dayKey();let message='Updated'
 if(action==='checkin'){
  if(a.lastCheckinDate!==today){a.points=(a.points||0)+5;a.streak=a.lastCheckinDate===yesterday(today)?(a.streak||0)+1:1;a.lastCheckinDate=today;message='Daily check-in complete: +5 points!'}
  else message='Nag-check-in ka na today.'
 }else if(action==='heartbeat'){
  const now=Date.now();const previous=Number(a.lastListenAt||0);const delta=previous?Math.floor((now-previous)/1000):0
  if(a.listenDate!==today){a.listenDate=today;a.listenSeconds=0}
  if(delta>=20&&delta<=45)a.listenSeconds=Math.min(7200,(a.listenSeconds||0)+delta)
  a.lastListenAt=now
  if((a.listenSeconds||0)>=7200&&a.missionAwardedDate!==today){a.points=(a.points||0)+20;a.missionAwardedDate=today;message='Mission complete: +20 points!'}
 }else return NextResponse.json({error:'Unknown action.'},{status:400})
 await writeJson(PATH,list)
 return NextResponse.json({ok:true,message,points:a.points||0,streak:a.streak||0,listenSeconds:a.listenDate===today?a.listenSeconds||0:0,missionComplete:a.missionAwardedDate===today})
}
