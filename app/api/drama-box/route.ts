import {NextResponse} from 'next/server'

export const dynamic='force-dynamic'
export const revalidate=0

// SepiaSearch indexes public PeerTube videos across participating instances.
// Public search is keyless; playback stays on the originating PeerTube host.
const SEARCH='https://sepiasearch.org/api/v1/search/videos'
type PeerVideo={uuid?:string;url?:string;embedPath?:string;name?:string;description?:string;duration?:number;views?:number;likes?:number;thumbnailPath?:string;channel?:{displayName?:string;name?:string};account?:{displayName?:string;name?:string};licence?:{label?:string}}
function safeUrl(value:string,base?:string){try{const u=new URL(value,base);return u.protocol==='https:'?u.toString():''}catch{return ''}}
export async function GET(request:Request){
 const params=new URL(request.url).searchParams
 const query=(params.get('search')||'short drama').trim().slice(0,120)
 const count=Math.min(30,Math.max(1,Number(params.get('count')||24)||24))
 if(!query)return NextResponse.json({videos:[]})
 try{
  const upstream=new URL(SEARCH);upstream.searchParams.set('search',query);upstream.searchParams.set('count',String(count));upstream.searchParams.set('nsfw','false')
  const response=await fetch(upstream,{headers:{Accept:'application/json','User-Agent':'YSFM1071-DramaBox/1.0'},cache:'no-store',signal:AbortSignal.timeout(12000)})
  if(!response.ok)throw new Error('Video search provider returned '+response.status)
  const body=await response.json() as {data?:PeerVideo[];total?:number}
  const videos=(Array.isArray(body.data)?body.data:[]).map((item)=>{
   const page=safeUrl(item.url||'')
   const host=page?new URL(page).origin:''
   const embed=item.embedPath?safeUrl(item.embedPath,host):item.uuid&&host?safeUrl('/videos/embed/'+encodeURIComponent(item.uuid),host):''
   const thumbnail=item.thumbnailPath?safeUrl(item.thumbnailPath,host):''
   return {id:item.uuid||page,title:item.name||'Untitled video',description:(item.description||'').slice(0,500),duration:Number(item.duration)||0,views:Number(item.views)||0,channel:item.channel?.displayName||item.channel?.name||item.account?.displayName||item.account?.name||'PeerTube creator',licence:item.licence?.label||'Licence not provided',thumbnail,embedUrl:embed,pageUrl:page}
  }).filter(v=>v.id&&v.embedUrl&&v.pageUrl)
  return NextResponse.json({videos,total:Number(body.total)||videos.length,source:'PeerTube / SepiaSearch'},{headers:{'Cache-Control':'public, s-maxage=120, stale-while-revalidate=600'}})
 }catch(error){return NextResponse.json({videos:[],total:0,error:error instanceof Error?error.message:'Drama search is temporarily unavailable.'},{status:502})}
}
