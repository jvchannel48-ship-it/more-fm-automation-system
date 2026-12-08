import {NextResponse} from 'next/server'
import {currentUser} from '@/lib/account-auth'
import {readJson,writeJson} from '@/lib/storage'
type Point={lat:number;lon:number;at:number}
type Trip={id:string;startedAt:number;endedAt?:number;points:Point[]}
const path=(id:string)=>'accounts/trips/'+id+'.json'
export async function GET(){const user=await currentUser();if(!user)return NextResponse.json({error:'Please log in.'},{status:401});const trips=await readJson<Trip[]>(path(user.id),[]);return NextResponse.json({trips},{headers:{'Cache-Control':'no-store'}})}
export async function POST(req:Request){const user=await currentUser();if(!user)return NextResponse.json({error:'Please log in.'},{status:401});const body=await req.json().catch(()=>({}));if(body.action==='delete'){await writeJson(path(user.id),[]);return NextResponse.json({ok:true})}const t=body.trip as Trip;if(body.action!=='save'||!t||typeof t.id!=='string'||!Array.isArray(t.points)||t.points.length>1500||t.points.some((p:Point)=>!Number.isFinite(p.lat)||!Number.isFinite(p.lon)||Math.abs(p.lat)>90||Math.abs(p.lon)>180||!Number.isFinite(p.at)))return NextResponse.json({error:'Invalid trip.'},{status:400});const list=await readJson<Trip[]>(path(user.id),[]);await writeJson(path(user.id),[{...t,points:t.points.slice(-1500)},...list.filter(x=>x.id!==t.id)].slice(0,30));return NextResponse.json({ok:true})}
