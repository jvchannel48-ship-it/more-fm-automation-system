import { NextResponse } from 'next/server'
export const dynamic='force-dynamic'
export async function POST(request:Request){
 const body=await request.json().catch(()=>({}))
 const fastMode=body.fastMode===true
 const message=typeof body.message==='string'?body.message.trim().slice(0,fastMode?500:1000):''
 if(!message)return NextResponse.json({error:'Mag-type muna ng message.'},{status:400})
 const endpoint='https://betadash-api-swordslush-production.up.railway.app/opera?ask='+encodeURIComponent(message)
 try{
  const response=await fetch(endpoint,{headers:{Accept:'application/json, text/plain'},cache:'no-store',signal:AbortSignal.timeout(fastMode?12000:18000)})
  const raw=await response.text()
  if(!response.ok)return NextResponse.json({error:'Hindi available ang AI service ngayon. Subukan ulit mamaya.'},{status:502})
  let reply=raw
  try{
   const data=JSON.parse(raw) as unknown
   const find=(value:unknown,depth=0):string|undefined=>{
    if(depth>4||value==null)return
    if(typeof value==='string')return value
    if(Array.isArray(value)){for(const item of value){const found=find(item,depth+1);if(found)return found}return}
    if(typeof value==='object'){const obj=value as Record<string,unknown>;for(const key of ['reply','answer','response','message','result','text','output']){const found=find(obj[key],depth+1);if(found)return found}for(const item of Object.values(obj)){const found=find(item,depth+1);if(found)return found}}
   }
   reply=find(data)||raw
  }catch{}
  return NextResponse.json({reply:reply.slice(0,5000)},{headers:{'Cache-Control':'no-store'}})
 }catch(error){console.error('[microsoft-ai] upstream request failed',error);return NextResponse.json({error:'Hindi makakonekta sa Microsoft AI service ngayon.'},{status:502})}
}
