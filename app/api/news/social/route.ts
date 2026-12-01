import {NextResponse} from 'next/server'
import {readJson,writeJson} from '@/lib/storage'
import {currentUser} from '@/lib/account-auth'
export const dynamic='force-dynamic'
type Kind='like'|'love'|'haha'|'wow'|'sad'|'angry'
type Comment={id:string;parentId:string|null;name:string;body:string;createdAt:string;likes:string[]}
type Story={reactions:Record<Kind,number>;userReactions:Record<string,Kind>;comments:Comment[]}
type Store=Record<string,Story>
type Account={id:string;name:string;avatarUrl?:string}
const PATH='station/discover-news-social.json'
const USERS='accounts/ysfm-users.json'
const empty=():Story=>({reactions:{like:0,love:0,haha:0,wow:0,sad:0,angry:0},userReactions:{},comments:[]})
async function withReactors(story:Story){const users=await readJson<Account[]>(USERS,[]);return {...story,reactionUsers:Object.entries(story.userReactions||{}).map(([id,reaction])=>{const a=users.find(x=>x.id===id);return a?{id,name:a.name,avatarUrl:a.avatarUrl||null,reaction}:null}).filter(Boolean)}}
export async function GET(req:Request){const key=new URL(req.url).searchParams.get('key')||'';if(!key||key.length>1500)return NextResponse.json({error:'Invalid story key'},{status:400});const all=await readJson<Store>(PATH,{});return NextResponse.json(await withReactors(all[key]||empty()))}
export async function POST(req:Request){
 const user=await currentUser()
 if(!user)return NextResponse.json({error:'Mag-login muna para makapag-react o mag-comment.'},{status:401})
 try{
  const b=await req.json();const key=typeof b.key==='string'?b.key:''
  if(!key||key.length>1500)return NextResponse.json({error:'Invalid story key'},{status:400})
  const all=await readJson<Store>(PATH,{});const s=all[key]||empty()
  if(b.action==='react'){
   const kind=b.reaction as Kind
   if(!Object.hasOwn(s.reactions,kind))return NextResponse.json({error:'Invalid reaction'},{status:400})
   const prev=s.userReactions[user.id]
   if(prev)s.reactions[prev]=Math.max(0,s.reactions[prev]-1)
   if(prev===kind)delete s.userReactions[user.id]
   else{s.userReactions[user.id]=kind;s.reactions[kind]++}
  }else if(b.action==='comment'||b.action==='reply'){
   const body=typeof b.body==='string'?b.body.trim().slice(0,1000):''
   if(!body)return NextResponse.json({error:'Write a comment first.'},{status:400})
   const parentId=b.action==='reply'&&typeof b.parentId==='string'?b.parentId:null
   if(parentId&&!s.comments.some(c=>c.id===parentId))return NextResponse.json({error:'Comment not found.'},{status:404})
   const users=await readJson<Account[]>(USERS,[]);const account=users.find(a=>a.id===user.id)
   s.comments.unshift({id:crypto.randomUUID(),parentId,name:account?.name||user.name,body,createdAt:new Date().toISOString(),likes:[]})
  }else if(b.action==='comment-like'){
   const c=s.comments.find(x=>x.id===b.commentId);if(!c)return NextResponse.json({error:'Comment not found.'},{status:404})
   c.likes=c.likes||[];c.likes=c.likes.includes(user.id)?c.likes.filter(x=>x!==user.id):[...c.likes,user.id]
  }else return NextResponse.json({error:'Unknown action'},{status:400})
  all[key]=s;await writeJson(PATH,all);return NextResponse.json(await withReactors(s))
 }catch{return NextResponse.json({error:'Could not save news interaction.'},{status:500})}
}
