import {NextResponse} from 'next/server'
import {readJson,writeJson} from '@/lib/storage'
import {currentUser,makeSession,sessionCookie,clearSessionCookie} from '@/lib/account-auth'
type Account={id?:string;name:string;email?:string;hash:string;salt:string;createdAt:string;subscription?:{plan:string;expiresAt:string|null}}
const PATH='accounts/ysfm-users.json'
export async function GET(){const user=await currentUser();if(!user)return NextResponse.json({user:null});const list=await readJson<Account[]>(PATH,[]);const a=list.find(x=>x.id===user.id);return NextResponse.json({user:a?{id:a.id,name:a.name,email:a.email,subscription:a.subscription||{plan:'Free',expiresAt:null}}:null})}
export async function PATCH(req:Request){const user=await currentUser();if(!user)return NextResponse.json({error:'Please log in.'},{status:401});try{const {name}=await req.json();if(typeof name!=='string'||name.trim().length<2||name.trim().length>60)return NextResponse.json({error:'Name must be 2–60 characters.'},{status:400});const list=await readJson<Account[]>(PATH,[]);const a=list.find(x=>x.id===user.id);if(!a||!a.email)return NextResponse.json({error:'Account not found.'},{status:404});a.name=name.trim();await writeJson(PATH,list);const res=NextResponse.json({ok:true,user:{name:a.name,email:a.email}});res.cookies.set(sessionCookie(makeSession({id:a.id!,name:a.name,email:a.email})));return res}catch{return NextResponse.json({error:'Could not update profile.'},{status:500})}}
export async function DELETE(){const res=NextResponse.json({ok:true});res.cookies.set(clearSessionCookie());return res}
