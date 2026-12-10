import {NextResponse} from 'next/server'

export const dynamic='force-dynamic'

const trustedHosts=new Set(['github.com','objects.githubusercontent.com','githubusercontent.com','f-droid.org','dl.f-droid.org'])

export async function POST(request:Request){
 try{
  const body=await request.json() as {package?:string;installUrl?:string;sourceCode?:string;sha256?:string}
  if(!body.package)return NextResponse.json({safe:false,error:'Missing app package.'},{status:400})
  const response=await fetch('https://raw.githubusercontent.com/2113apps/verified-android-apps/main/apps.json',{cache:'no-store',headers:{Accept:'application/json'}})
  if(!response.ok)throw new Error('Verified app catalog is unavailable.')
  const data=await response.json() as {apps:Array<{package:string;sourceCode:string;sourceRelease?:string;page:string;sha256:string;antiFeatures:string[]}>}
  const app=(data.apps||[]).find(item=>item.package===body.package)
  if(!app)return NextResponse.json({safe:false,error:'This app is no longer listed in the verified catalog.'},{status:404})
  const installUrl=app.sourceRelease||app.page
  const parsedInstall=new URL(installUrl)
  const parsedSource=new URL(app.sourceCode)
  if(parsedInstall.protocol!=='https:'||parsedSource.protocol!=='https:'||!trustedHosts.has(parsedInstall.hostname)||parsedSource.hostname!=='github.com')return NextResponse.json({safe:false,error:'The APK source is not on an approved HTTPS publisher host.'},{status:422})
  if(!/^[a-f0-9]{64}$/i.test(app.sha256)||app.sha256.toLowerCase()!==String(body.sha256||'').toLowerCase())return NextResponse.json({safe:false,error:'The published SHA-256 fingerprint is missing or does not match the catalog.'},{status:422})
  if(!Array.isArray(app.antiFeatures)||app.antiFeatures.length!==0)return NextResponse.json({safe:false,error:'The catalog lists an app warning. Installation was stopped.'},{status:422})
  return NextResponse.json({safe:true,package:app.package,installUrl,sha256:app.sha256,checks:['App package matches verified catalog','HTTPS publisher source approved','Published SHA-256 fingerprint matches catalog','No declared catalog anti-features']})
 }catch(error){return NextResponse.json({safe:false,error:error instanceof Error?error.message:'Could not verify this APK.'},{status:503})}
}
