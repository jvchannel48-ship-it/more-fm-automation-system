import { NextRequest,NextResponse } from 'next/server'
import { createHmac,timingSafeEqual } from 'node:crypto'
import { encryptToken,graphGet,savePendingPages } from '@/lib/facebook'
export const dynamic='force-dynamic'
export async function GET(request:NextRequest){
 const fail=(message:string)=>NextResponse.redirect(new URL('/facebook-status?error='+encodeURIComponent(message),request.url))
 const code=request.nextUrl.searchParams.get('code');const state=request.nextUrl.searchParams.get('state')||''
 const cookie=request.cookies.get('ysfm_fb_oauth_state')?.value||''
 const [raw,sig]=state.split('.');const secret=process.env.FACEBOOK_TOKEN_ENCRYPTION_KEY
 if(!code||!raw||!sig||!cookie||raw!==cookie||!secret)return fail('Facebook authorization was cancelled or expired.')
 const expected=createHmac('sha256',secret).update(raw).digest('hex')
 const a=Buffer.from(sig),b=Buffer.from(expected);if(a.length!==b.length||!timingSafeEqual(a,b))return fail('Invalid OAuth state.')
 const appId=process.env.META_APP_ID,appSecret=process.env.META_APP_SECRET
 if(!appId||!appSecret)return fail('Meta app credentials are missing in Vercel.')
 const redirectUri=new URL('/api/facebook/callback',request.url).toString()
 try{
  const tokenUrl=new URL('https://graph.facebook.com/v27.0/oauth/access_token')
  tokenUrl.searchParams.set('client_id',appId);tokenUrl.searchParams.set('client_secret',appSecret);tokenUrl.searchParams.set('redirect_uri',redirectUri);tokenUrl.searchParams.set('code',code)
  const tokenRes=await fetch(tokenUrl,{cache:'no-store'});const tokenData=await tokenRes.json()
  if(!tokenRes.ok||!tokenData.access_token)throw new Error(tokenData.error?.message||'Could not exchange Facebook authorization code.')
  const longUrl=new URL('https://graph.facebook.com/v27.0/oauth/access_token')
  longUrl.searchParams.set('grant_type','fb_exchange_token');longUrl.searchParams.set('client_id',appId);longUrl.searchParams.set('client_secret',appSecret);longUrl.searchParams.set('fb_exchange_token',tokenData.access_token)
  const longRes=await fetch(longUrl,{cache:'no-store'});const longData=await longRes.json()
  const userToken=longRes.ok&&longData.access_token?longData.access_token:tokenData.access_token
  const result=await graphGet('/me/accounts?fields=id,name,access_token,tasks&limit=100',userToken)
  const pages=(result.data||[]).filter((p:any)=>p.id&&p.name&&p.access_token).map((p:any)=>({id:String(p.id),name:String(p.name),encryptedToken:encryptToken(String(p.access_token))}))
  if(!pages.length)throw new Error('No Page with publishing access was found. Check that your Facebook account has Page content permissions.')
  await savePendingPages(pages,Date.now()+10*60*1000)
  const response=NextResponse.redirect(new URL('/facebook-status?authorized=1',request.url));response.cookies.delete('ysfm_fb_oauth_state');return response
 }catch(error){return fail(error instanceof Error?error.message:'Facebook connection failed.')}
}
