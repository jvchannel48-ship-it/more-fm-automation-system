import {NextResponse} from 'next/server'
import {randomUUID} from 'node:crypto'
import {currentUser} from '@/lib/account-auth'
import {readJson,writeJson} from '@/lib/storage'
import type {Reaction} from '@/lib/media-feed'
type Account={id:string;name:string;email:string;avatarUrl?:string}
type Post={id:string;text:string;createdAt:string;authorId:string;authorName:string;authorAvatar?:string;reactions:Record<Reaction,number>;userReactions:Record<string,Reaction>}
const POSTS='community/text-posts.json'
const USERS='accounts/ysfm-users.json'
const empty=():Record<Reaction,number>=>({like:0,love:0,haha:0,wow:0,sad:0,angry:0})
async function withReactors(posts:Post[]){
 const users=await readJson<Account[]>(USERS,[])
 return posts.map(p=>({...p,reactors:Object.entries(p.userReactions||{}).map(([id,reaction])=>{const u=users.find(x=>x.id===id);return u?{id,name:u.name,avatarUrl:u.avatarUrl||null,reaction}:null}).filter(Boolean)}))
}
export async function GET(){
 const posts=await readJson<Post[]>(POSTS,[])
 return NextResponse.json(await withReactors(posts))
}
export async function POST(req:Request){
 const user=await currentUser()
 if(!user)return NextResponse.json({error:'Mag-login muna para makapag-post.'},{status:401})
 try{
  const body=await req.json()
  const text=typeof body.text==='string'?body.text.trim():''
  if(!text)return NextResponse.json({error:'Text lang ang kailangan sa post.'},{status:400})
  if(text.length>2000)return NextResponse.json({error:'Maximum 2,000 characters.'},{status:413})
  const accounts=await readJson<Account[]>(USERS,[])
  const account=accounts.find(a=>a.id===user.id)
  if(!account)return NextResponse.json({error:'Account not found.'},{status:404})
  const posts=await readJson<Post[]>(POSTS,[])
  const post:Post={id:randomUUID(),text,createdAt:new Date().toISOString(),authorId:user.id,authorName:account.name,authorAvatar:account.avatarUrl,reactions:empty(),userReactions:{}}
  const next=[post,...posts].slice(0,1000)
  await writeJson(POSTS,next)
  return NextResponse.json((await withReactors([post]))[0],{status:201})
 }catch(error){
  console.error('[morefm] community text post failed',error)
  return NextResponse.json({error:'Hindi ma-save ang post sa Supabase.'},{status:500})
 }
}
