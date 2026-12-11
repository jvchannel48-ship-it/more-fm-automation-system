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
  const rawVideos=(Array.isArray(body.data)?body.data:[]).map((item)=>{
   const page=safeUrl(item.url||'')
   const host=page?new URL(page).origin:''
   const embed=item.embedPath?safeUrl(item.embedPath,host):item.uuid&&host?safeUrl('/videos/embed/'+encodeURIComponent(item.uuid),host):''
   const thumbnail=item.thumbnailPath?safeUrl(item.thumbnailPath,host):''
   return {id:item.uuid||page,title:item.name||'Untitled video',description:(item.description||'').slice(0,500),duration:Number(item.duration)||0,views:Number(item.views)||0,channel:item.channel?.displayName||item.channel?.name||item.account?.displayName||item.account?.name||'PeerTube creator',licence:item.licence?.label||'Licence not provided',thumbnail,embedUrl:embed,pageUrl:page}
  }).filter(v=>v.id&&v.embedUrl&&v.pageUrl)
  const normalized=query.toLowerCase().replace(/[^a-z0-9\s]/g,' ').trim()
  const tokens=normalized.split(/\s+/).filter(t=>t.length>1&&!['the','and','for','with','all','show','video'].includes(t))
  const broadDrama=/^(drama|series|episode|episodes|short drama|mini drama)$/i.test(normalized)
  const dramaTerms=['drama','series','episode','episodes','mini series','short film','romance','story','love story','ceo','billionaire','contract marriage','secret heir','revenge']
  const ranked=rawVideos.map(v=>{const title=v.title.toLowerCase();const text=(title+' '+v.description.toLowerCase()+' '+v.channel.toLowerCase());let score=0;let matched=0;for(const token of tokens){if(title.includes(token)){score+=5;matched++}else if(text.includes(token)){score+=2;matched++}}if(broadDrama&&dramaTerms.some(term=>text.includes(term)))score+=4;if(normalized.includes('ai')&&/(ai|ceo|billionaire|romance|drama|mini series)/.test(text))score+=2;return {v,score,matched}})
  const minMatches=tokens.length>1?Math.min(2,tokens.length):1
  const videos=ranked.filter(x=>x.score>0&&(broadDrama||x.matched>=minMatches)).sort((a,b)=>b.score-a.score).slice(0,count).map(x=>x.v)
  return NextResponse.json({videos,total:videos.length,source:'PeerTube / SepiaSearch'},{headers:{'Cache-Control':'public, s-maxage=120, stale-while-revalidate=600'}})
 }catch(error){return NextResponse.json({videos:[],total:0,error:error instanceof Error?error.message:'Drama search is temporarily unavailable.'},{status:502})}
}
