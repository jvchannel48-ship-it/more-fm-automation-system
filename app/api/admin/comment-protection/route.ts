import {NextResponse} from 'next/server'
import {isAdmin} from '@/lib/auth'
import {readJson,writeJson} from '@/lib/storage'
export const dynamic='force-dynamic'
const PATH='station/comment-protection.json'
type Settings={enabled:boolean;banHours:number;blockedTerms:string[]}
const defaults:Settings={enabled:false,banHours:24,blockedTerms:['putang ina','putangina','fuck','fucking','shit','bitch','asshole','gago','tanga','bobo','tarantado','leche','pakyu']}
export async function GET(){if(!await isAdmin())return NextResponse.json({error:'Unauthorized'},{status:401});return NextResponse.json(await readJson<Settings>(PATH,defaults))}
export async function PUT(req:Request){if(!await isAdmin())return NextResponse.json({error:'Unauthorized'},{status:401});try{const b=await req.json();const current=await readJson<Settings>(PATH,defaults);const next={enabled:typeof b.enabled==='boolean'?b.enabled:current.enabled,banHours:typeof b.banHours==='number'?Math.max(1,Math.min(24,b.banHours)):current.banHours,blockedTerms:Array.isArray(b.blockedTerms)?b.blockedTerms.filter((x:any)=>typeof x==='string').slice(0,100):current.blockedTerms};await writeJson(PATH,next);return NextResponse.json(next)}catch{return NextResponse.json({error:'Settings failed'},{status:500})}}