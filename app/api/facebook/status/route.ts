import {NextRequest,NextResponse} from 'next/server'
import {isAdmin} from '@/lib/auth'
import {clearPendingPages,decryptToken,getFacebookConfig,getPendingPages,saveFacebookConfig} from '@/lib/facebook'
export const dynamic='force-dynamic'
export async function GET(){if(!await isAdmin())return NextResponse.json({error:'Admin login required'},{status:401});const c=await getFacebookConfig();return NextResponse.json({connected:c.connected,pageName:c.pageName,pageId:c.pageId,enabled:c.enabled,intervalMinutes:c.intervalMinutes,lastPostedAt:c.lastPostedAt,lastPostId:c.lastPostId,lastError:c.lastError,pendingPages:(await getPendingPages()).map(p=>({id:p.id,name:p.name}))})}
export async function POST(req:NextRequest){
 if(!await isAdmin())return NextResponse.json({error:'Admin login required'},{status:401})
 const body=await req.json().catch(()=>({}));const c=await getFacebookConfig()
 if(body.action==='selectPage'){
  const page=(await getPendingPages()).find(p=>p.id===String(body.pageId));if(!page)return NextResponse.json({error:'Page selection expired. Connect again.'},{status:400})
  await saveFacebookConfig({...c,connected:true,pageId:page.id,pageName:page.name,encryptedToken:page.encryptedToken,enabled:false,lastPostedAt:0,lastTrackUid:undefined,lastError:undefined});await clearPendingPages();return NextResponse.json({ok:true})
 }
 if(body.action==='settings'){
  const interval=Number(body.intervalMinutes);if(![15,30,60,120,240].includes(interval))return NextResponse.json({error:'Invalid posting interval.'},{status:400})
  await saveFacebookConfig({...c,enabled:body.enabled===true&&c.connected,intervalMinutes:interval});return NextResponse.json({ok:true})
 }
 return NextResponse.json({error:'Invalid action'},{status:400})
}
export async function DELETE(){if(!await isAdmin())return NextResponse.json({error:'Admin login required'},{status:401});const c=await getFacebookConfig();await saveFacebookConfig({...c,connected:false,enabled:false,pageId:undefined,pageName:undefined,encryptedToken:undefined,lastTrackUid:undefined,lastError:undefined});await clearPendingPages();return NextResponse.json({ok:true})}
