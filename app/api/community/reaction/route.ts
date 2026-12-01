import {NextResponse} from 'next/server'
import {currentUser} from '@/lib/account-auth'
import {readJson,writeJson} from '@/lib/storage'
import type {Reaction} from '@/lib/media-feed'
type Account={id:string;name:string;avatarUrl?:string}
type Post={id:string;text:string;createdAt:string;authorId:string;authorName:string;authorAvatar?:string;reactions:Record<Reaction,number>;userReactions:Record<string,Reaction>}
const POSTS='community/text-posts.json'
const USERS='accounts/ysfm-users.json'
const valid:Reaction[]=['like','love','haha','wow','sad','angry']
export async function POST(req:Request){
 const user=await currentUser()
 if(!user)return NextResponse.json({error:'Mag-login muna para makapag-react.'},{status:401})
 try{
  const {postId,reaction}=await req.json()
  if(typeof postId!=='string'||!valid.includes(reaction))return NextResponse.json({error:'Invalid reaction.'},{status:400})
  const posts=await readJson<Post[]>(POSTS,[])
  const post=posts.find(p=>p.id===postId)
  if(!post)return NextResponse.json({error:'Post not found.'},{status:404})
  post.reactions=post.reactions||{like:0,love:0,haha:0,wow:0,sad:0,angry:0}
  post.userReactions=post.userReactions||{}
  const previous=post.userReactions[user.id]
  if(previous)post.reactions[previous]=Math.max(0,(post.reactions[previous]||0)-1)
  if(previous===reaction)delete post.userReactions[user.id]
  else{post.userReactions[user.id]=reaction;post.reactions[reaction]++}
  await writeJson(POSTS,posts)
  const accounts=await readJson<Account[]>(USERS,[])
  const reactors=Object.entries(post.userReactions).map(([id,kind])=>{const a=accounts.find(x=>x.id===id);return a?{id,name:a.name,avatarUrl:a.avatarUrl||null,reaction:kind}:null}).filter(Boolean)
  return NextResponse.json({...post,reactors})
 }catch(error){
  console.error('[morefm] community reaction failed',error)
  return NextResponse.json({error:'Hindi ma-save ang reaction.'},{status:500})
 }
}
