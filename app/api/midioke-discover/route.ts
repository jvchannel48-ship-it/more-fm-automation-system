import {NextResponse} from 'next/server'

export const revalidate=3600
export const dynamic='force-dynamic'

type VerifiedApp={
 name:string;package:string;page:string;category:string;version:string;released:string;size:number;sha256:string;signers:string[];signedBy:string;source:string;sourceRelease?:string;sourceCode:string;license?:string|null;minAndroid?:string;permissions:number;trackers:string[];antiFeatures:string[];icon?:string;description?:string
}

export async function GET(){
 try{
  const response=await fetch('https://raw.githubusercontent.com/2113apps/verified-android-apps/main/apps.json',{next:{revalidate:3600},headers:{'Accept':'application/json'}})
  if(!response.ok)throw new Error('Verified APK catalog is temporarily unavailable.')
  const data=await response.json() as {apps:VerifiedApp[]}
  const apps=(data.apps||[]).filter(app=>app.name&&app.package&&app.page&&app.sourceCode&&Array.isArray(app.antiFeatures)&&app.antiFeatures.length===0&&app.sha256).sort((a,b)=>(b.released||'').localeCompare(a.released||'')).slice(0,300).map(app=>{
   let owner='github'
   try{owner=new URL(app.sourceCode).pathname.split('/').filter(Boolean)[0]||'github'}catch{}
   const repoPath=new URL(app.sourceCode).pathname.split('/').filter(Boolean);const repository=repoPath.length>=2?repoPath[0]+'/'+repoPath[1]:'';return {name:app.name,package:app.package,page:app.page,description:app.description||'',image:app.icon|| (repository?'https://opengraph.githubassets.com/1/'+repository:''),category:app.category||'Android Apps',version:app.version||'Latest',released:app.released||'',size:Number(app.size||0),sha256:app.sha256,signedBy:app.signedBy||'Not specified',source:app.source||'Open source',sourceRelease:app.sourceRelease||'',sourceCode:app.sourceCode,license:app.license||null,minAndroid:app.minAndroid||'Not specified',permissions:Number(app.permissions||0),trackers:Array.isArray(app.trackers)?app.trackers:[],icon:'https://github.com/'+encodeURIComponent(owner)+'.png',installUrl:app.sourceRelease||app.page}
  })
  return NextResponse.json({apps,source:'2113 Apps verified Android app index',updatedAt:new Date().toISOString()},{headers:{'Cache-Control':'public, s-maxage=3600, stale-while-revalidate=86400'}})
 }catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Unable to load verified APK catalog.'},{status:503,headers:{'Cache-Control':'no-store'}})}
}
