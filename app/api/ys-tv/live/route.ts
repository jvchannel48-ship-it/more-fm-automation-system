import {NextResponse} from 'next/server'

export const dynamic='force-dynamic'
export const revalidate=0

type YouTubeItem={id:{videoId?:string;playlistId?:string};snippet:{title:string;description:string;thumbnails?:{high?:{url:string};medium?:{url:string};default?:{url:string}};channelTitle:string;publishedAt:string}}
async function searchYouTube(key:string,q:string,type:'video'|'playlist',pageToken?:string){
 const url=new URL('https://www.googleapis.com/youtube/v3/search')
 url.searchParams.set('key',key);url.searchParams.set('part','snippet');url.searchParams.set('q',q||'full episodes movies')
 url.searchParams.set('type',type);url.searchParams.set('maxResults','24');url.searchParams.set('regionCode','PH');url.searchParams.set('relevanceLanguage','tl')
 url.searchParams.set('safeSearch','strict');url.searchParams.set('order','relevance')
 if(type==='video'){url.searchParams.set('videoDuration','long');url.searchParams.set('videoEmbeddable','true')}
 if(pageToken&&type==='video')url.searchParams.set('pageToken',pageToken)
 const response=await fetch(url,{cache:'no-store'})
 const data=await response.json()
 if(!response.ok)throw new Error(data?.error?.message||'YouTube API request failed')
 return data as {items:YouTubeItem[];nextPageToken?:string;pageInfo?:{totalResults?:number}}
}
export async function GET(request:Request){
 try{
  const key=process.env.YOUTUBE_API_KEY
  if(!key)return NextResponse.json({items:[],playlists:[],message:'Hindi pa naka-set ang YOUTUBE_API_KEY sa Vercel Environment Variables.'},{status:503,headers:{'Cache-Control':'no-store'}})
  const params=new URL(request.url).searchParams
  const q=(params.get('q')||'').trim().slice(0,120)
  const token=(params.get('pageToken')||'').slice(0,500)
  const [videos,lists]=await Promise.all([
   searchYouTube(key,q+' full episode movie', 'video',token||undefined),
   token?Promise.resolve({items:[]} as {items:YouTubeItem[]}):searchYouTube(key,q+' full episodes playlist','playlist')
  ])
  const items=(videos.items||[]).filter(v=>v.id?.videoId).map(v=>({id:v.id.videoId,title:v.snippet.title,description:v.snippet.description,channel:v.snippet.channelTitle,publishedAt:v.snippet.publishedAt,thumbnail:v.snippet.thumbnails?.high?.url||v.snippet.thumbnails?.medium?.url||v.snippet.thumbnails?.default?.url||'',url:'https://www.youtube.com/watch?v='+v.id.videoId,embedUrl:'https://www.youtube-nocookie.com/embed/'+v.id.videoId}))
  const playlists=(lists.items||[]).filter(v=>v.id?.playlistId).map(v=>({id:v.id.playlistId,title:v.snippet.title,description:v.snippet.description,channel:v.snippet.channelTitle,thumbnail:v.snippet.thumbnails?.high?.url||v.snippet.thumbnails?.medium?.url||'',url:'https://www.youtube.com/playlist?list='+v.id.playlistId,embedUrl:'https://www.youtube-nocookie.com/embed/videoseries?list='+v.id.playlistId}))
  return NextResponse.json({items,playlists,nextPageToken:videos.nextPageToken||null,total:videos.pageInfo?.totalResults||0,source:'YouTube Data API v3'},{headers:{'Cache-Control':'public, s-maxage=120, stale-while-revalidate=600'}})
 }catch(error){return NextResponse.json({items:[],playlists:[],message:error instanceof Error?error.message:'Hindi ma-load ang YouTube search.'},{status:502,headers:{'Cache-Control':'no-store'}})}
}
