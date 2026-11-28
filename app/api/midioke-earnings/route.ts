import { NextRequest, NextResponse } from 'next/server'
import { isAdmin } from '@/lib/auth'
import { readJson, writeJson } from '@/lib/storage'

const PATH='midioke/monetization.json'
type Entry={id:string;type:'revenue'|'withdrawal';amount:number;source?:string;note?:string;network?:string;phone?:string;promo?:string;status?:'pending'|'approved'|'rejected'|'fulfilled';createdAt:string;updatedAt?:string}
type Store={entries:Entry[]}
const networks=['DITO','SMART','GLOBE','TNT','TM','GOMO']
async function getStore(){const s=await readJson<Store>(PATH,{entries:[]});return {entries:Array.isArray(s.entries)?s.entries:[]}}
export async function GET(){if(!(await isAdmin()))return NextResponse.json({error:'Unauthorized'},{status:401});const s=await getStore();const revenue=s.entries.filter(e=>e.type==='revenue').reduce((n,e)=>n+e.amount,0);const requests=s.entries.filter(e=>e.type==='withdrawal');return NextResponse.json({entries:s.entries,revenue,requested:requests.filter(e=>e.status==='pending').reduce((n,e)=>n+e.amount,0),withdrawals:requests},{headers:{'Cache-Control':'no-store'}})}
export async function POST(req:NextRequest){
 const body=await req.json().catch(()=>null);if(!body)return NextResponse.json({error:'Invalid JSON'},{status:400})
 const admin=await isAdmin();const s=await getStore();const now=new Date().toISOString()
 if(body.action==='request'){
  const amount=Number(body.amount),phone=String(body.phone||'').trim(),network=String(body.network||'').toUpperCase(),promo=String(body.promo||'').trim()
  if(!Number.isInteger(amount)||amount<10||amount>1000)return NextResponse.json({error:'Amount must be ₱10–₱1000'},{status:400})
  if(!networks.includes(network)||phone.length<10||phone.length>16||!/^\+?[0-9]{10,15}$/.test(phone.replace(/[ -]/g,''))||promo.length>120)return NextResponse.json({error:'Check network, mobile number and promo'},{status:400})
  const entry:Entry={id:crypto.randomUUID(),type:'withdrawal',amount,phone,network,promo,status:'pending',createdAt:now}
  s.entries.push(entry);await writeJson(PATH,s);return NextResponse.json({ok:true,request:entry})
 }
 if(!admin)return NextResponse.json({error:'Unauthorized'},{status:401})
 if(body.action==='revenue'){
  const amount=Number(body.amount),source=String(body.source||'').trim(),note=String(body.note||'').trim()
  if(!Number.isFinite(amount)||amount<=0||amount>10000000||source.length<2||source.length>100||note.length>500)return NextResponse.json({error:'Enter a valid verified revenue amount and source'},{status:400})
  const entry:Entry={id:crypto.randomUUID(),type:'revenue',amount,source,note,createdAt:now};s.entries.push(entry);await writeJson(PATH,s);return NextResponse.json({ok:true,entry})
 }
 if(body.action==='status'){
  const id=String(body.id||''),status=body.status;if(!['approved','rejected','fulfilled'].includes(status))return NextResponse.json({error:'Invalid status'},{status:400})
  const e=s.entries.find(e=>e.id===id&&e.type==='withdrawal');if(!e)return NextResponse.json({error:'Request not found'},{status:404})
  if(status==='fulfilled'&&e.status!=='approved')return NextResponse.json({error:'Approve request before marking fulfilled'},{status:400})\n  if(status==='approved'){const earned=s.entries.filter(x=>x.type==='revenue').reduce((n,x)=>n+x.amount,0);const committed=s.entries.filter(x=>x.type==='withdrawal'&&(x.status==='approved'||x.status==='fulfilled')).reduce((n,x)=>n+x.amount,0);if(e.amount>earned-committed)return NextResponse.json({error:'Insufficient recorded revenue available to approve this load request'},{status:400})}
  e.status=status;e.updatedAt=now;await writeJson(PATH,s);return NextResponse.json({ok:true,entry:e})
 }
 return NextResponse.json({error:'Unknown action'},{status:400})
}
