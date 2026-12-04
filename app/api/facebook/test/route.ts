import {NextRequest,NextResponse} from 'next/server'
import {isAdmin} from '@/lib/auth'
import {decryptToken,getFacebookConfig,graphPost,saveFacebookConfig} from '@/lib/facebook'
export const dynamic='force-dynamic'
export const maxDuration=30
export async function POST(_request:NextRequest){
 if(!await isAdmin())return NextResponse.json({error:'Admin login required'},{status:401})
 const config=await getFacebookConfig()
 if(!config.connected||!config.pageId||!config.encryptedToken)return NextResponse.json({error:'Connect a Facebook Page first.'},{status:400})
 try{
  const stamp=new Date().toLocaleString('en-PH',{timeZone:'Asia/Manila'})
  const message='🧪 YS FM 107.1 — FACEBOOK INTEGRATION TEST\n\nThis is a test post to verify that YS FM can publish to this Facebook Page using Meta Graph API.\n\nYour Home of Romantic Music\nTest time: '+stamp+' (Philippine time)\n\nNo music track was posted. This message was sent because the Test Facebook Post button was pressed.'
  const result=await graphPost('/'+config.pageId+'/feed',decryptToken(config.encryptedToken),{message})
  await saveFacebookConfig({...config,lastError:undefined})
  return NextResponse.json({ok:true,postId:result.id,pageName:config.pageName,message:'Test post successfully published to your Facebook Page.'})
 }catch(error){
  const message=error instanceof Error?error.message:'Facebook test post failed'
  await saveFacebookConfig({...config,lastError:message})
  console.error('[ysfm-facebook-test]',message)
  return NextResponse.json({error:message},{status:502})
 }
}
