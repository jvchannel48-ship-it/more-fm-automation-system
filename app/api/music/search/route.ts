import {NextResponse} from 'next/server'

type Track={id:string;title:string;artist:string;thumbnail:string;duration:string;url:string}
const first=(...values:unknown[])=>values.find(v=>typeof v==='string'&&v.trim()) as string|undefined
function normalize(raw:any):Track[]{
 const source=Array.isArray(raw)?raw:(raw?.items||raw?.results||raw?.result||raw?.videos||raw?.tracks||raw?.data?.items||raw?.data?.results||raw?.data?.videos||raw?.data||[])
 const rows=Array.isArray(source)?source:[]
 return rows.map((item:any)=>{
  const id=first(item?.videoId,item?.video_id,item?.id?.videoId,item?.id?.video_id,item?.id,item?.youtubeId,item?.key)
  const url=first(item?.url,item?.videoUrl,item?.video_url,item?.link)
  const videoId=id||url?.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{6,})/)?.[1]
  if(!videoId)return null
  return {id:videoId,title:first(item?.title,item?.name,item?.snippet?.title)||'Untitled video',artist:first(item?.artist,item?.channel,item?.uploader,item?.author,item?.channelTitle,item?.snippet?.channelTitle)||'YouTube',thumbnail:first(item?.thumbnail,item?.thumbnailUrl,item?.thumbnail_url,item?.image,item?.snippet?.thumbnails?.high?.url,item?.snippet?.thumbnails?.medium?.url)||'https://i.ytimg.com/vi/'+videoId+'/hqdefault.jpg',duration:first(item?.durationString,item?.duration_text,item?.duration)||'',url:'https://www.youtube.com/watch?v='+videoId} as Track
 }).filter(Boolean) as Track[]
}
export async function GET(request:Request){
 const url=new URL(request.url)
 const q=url.searchParams.get('q')?.trim().slice(0,160)||''
 if(!q)return NextResponse.json({tracks:[],count:0})
 try{
  const upstream='https://ceddsrestapi.vercel.app/search/ytsearch?query='+encodeURIComponent(q)
  const response=await fetch(upstream,{headers:{'Accept':'application/json','User-Agent':'HomeRadioPhilippines/1.0'},cache:'no-store',signal:AbortSignal.timeout(20000)})
  if(!response.ok)throw new Error('Music search service returned '+response.status)
  const raw=await response.json()
  const tracks=normalize(raw)
  return NextResponse.json({tracks,count:tracks.length,nextPageToken:raw?.nextPageToken||raw?.continuationToken||null},{headers:{'Cache-Control':'no-store'}})
 }catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Music search is unavailable right now.',tracks:[]},{status:502})}
}
