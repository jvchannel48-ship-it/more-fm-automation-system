import {NextResponse} from 'next/server'
import {readJson} from '@/lib/storage'
type Account={id?:string;name:string;location?:string;verifiedBadge?:boolean}
export async function GET(_req:Request,{params}:{params:Promise<{id:string}>}){const {id}=await params;if(!/^[a-f0-9]{32}$/i.test(id))return NextResponse.json({error:'Profile not found.'},{status:404});const list=await readJson<Account[]>('accounts/ysfm-users.json',[]);const a=list.find(x=>(x.id||'').replace(/-/g,'').toLowerCase()===id.toLowerCase());if(!a)return NextResponse.json({error:'Profile not found.'},{status:404});return NextResponse.json({name:a.name,location:a.location||'',verifiedBadge:a.verifiedBadge===true},{headers:{'Cache-Control':'public, max-age=60, stale-while-revalidate=300'}})}
