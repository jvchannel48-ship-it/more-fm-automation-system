import {createHmac} from 'node:crypto'
import {NextRequest,NextResponse} from 'next/server'
import {currentUser} from '@/lib/account-auth'

export const runtime='nodejs'
export const dynamic='force-dynamic'

function base64url(value:string){return Buffer.from(value).toString('base64url')}
function sign(payload:Record<string,unknown>,secret:string){
  const header=base64url(JSON.stringify({alg:'HS256',typ:'JWT'}))
  const body=base64url(JSON.stringify(payload))
  const input=header+'.'+body
  const signature=createHmac('sha256',secret).update(input).digest('base64url')
  return input+'.'+signature
}

export async function POST(request:NextRequest){
  try{
    const user=await currentUser()
    if(!user)return NextResponse.json({error:'Please sign in to join a room.'},{status:401})
    const apiKey=process.env.LIVEKIT_API_KEY
    const apiSecret=process.env.LIVEKIT_API_SECRET
    if(!apiKey||!apiSecret||!process.env.LIVEKIT_URL){
      return NextResponse.json({error:'LiveKit is not fully configured. Add LIVEKIT_API_SECRET in Vercel.'},{status:503})
    }
    const body=await request.json().catch(()=>({}))
    const room=typeof body.room==='string'?body.room.trim():''
    if(!/^[a-zA-Z0-9_-]{3,64}$/.test(room)){
      return NextResponse.json({error:'Room name must be 3–64 letters, numbers, hyphens, or underscores.'},{status:400})
    }
    const now=Math.floor(Date.now()/1000)
    const token=sign({
      iss:apiKey,
      sub:user.id,
      name:user.name.slice(0,80),
      nbf:now-5,
      exp:now+60*60,
      video:{roomJoin:true,room,canPublish:true,canSubscribe:true,canPublishData:true}
    },apiSecret)
    return NextResponse.json({token,serverUrl:process.env.LIVEKIT_URL,room,identity:user.id,displayName:user.name})
  }catch{
    return NextResponse.json({error:'Unable to create a LiveKit access token.'},{status:500})
  }
}
