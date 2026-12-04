import { NextRequest,NextResponse } from 'next/server'
import { createHmac,randomBytes } from 'node:crypto'
import { isAdmin } from '@/lib/auth'
export const dynamic='force-dynamic'
export async function GET(request:NextRequest){
 if(!await isAdmin())return NextResponse.json({error:'Admin login required'},{status:401})
 const appId=process.env.META_APP_ID
 if(!appId||!process.env.META_APP_SECRET)return NextResponse.json({error:'Meta App ID/Secret are not configured in Vercel.'},{status:503})
 const secret=process.env.FACEBOOK_TOKEN_ENCRYPTION_KEY
 if(!secret)return NextResponse.json({error:'ADMIN_SECRET is required for OAuth state security.'},{status:503})
 const state=randomBytes(24).toString('hex');const signature=createHmac('sha256',secret).update(state).digest('hex')
 const redirectUri=new URL('/api/facebook/callback',request.url).toString()
 const url=new URL('https://www.facebook.com/v27.0/dialog/oauth')
 url.searchParams.set('client_id',appId);url.searchParams.set('redirect_uri',redirectUri);url.searchParams.set('state',state+'.'+signature)
 url.searchParams.set('response_type','code');url.searchParams.set('scope','pages_show_list,pages_manage_posts,pages_read_engagement')
 const response=NextResponse.redirect(url)
 response.cookies.set('ysfm_fb_oauth_state',state,{httpOnly:true,secure:true,sameSite:'lax',path:'/',maxAge:600})
 return response
}
