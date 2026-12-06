import {NextResponse} from 'next/server'

const FEEDS:Record<string,string>={
 'papa-dudut':'https://anchor.fm/s/690e1334/podcast/rss',
 'tv-patrol':'https://omny.fm/shows/tv-patrol/playlists/podcast.rss'
}
function decode(value:string){return value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').trim()}
function tag(xml:string,name:string){const m=xml.match(new RegExp('<'+name+'(?:\\s[^>]*)?>([\\s\\S]*?)<\\/'+name+'>','i'));return m?decode(m[1]):''}
export async function GET(request:Request){
 const id=new URL(request.url).searchParams.get('show')||''
 const feed=FEEDS[id]
 if(!feed)return NextResponse.json({episodes:[]},{status:200})
 try{
  const response=await fetch(feed,{headers:{'User-Agent':'YSFM1071-PodcastReader/1.0','Accept':'application/rss+xml, application/xml, text/xml'},next:{revalidate:900},signal:AbortSignal.timeout(12000)})
  if(!response.ok)throw new Error('Podcast feed returned '+response.status)
  const xml=await response.text()
  const blocks=xml.match(/<item(?:\\s[^>]*)?>[\\s\\S]*?<\\/item>/gi)||[]
  const episodes=blocks.slice(0,40).map(item=>{
   const enclosure=item.match(/<enclosure\\b[^>]*url=["']([^"']+)["'][^>]*>/i)
   const media=item.match(/<(?:media:content|content)\\b[^>]*(?:url|href)=["']([^"']+)["'][^>]*>/i)
   const audioUrl=decode(enclosure?.[1]||media?.[1]||'')
   return {title:tag(item,'title'),audioUrl,published:tag(item,'pubDate'),duration:tag(item,'itunes:duration'),description:tag(item,'description'),link:tag(item,'link')}
  }).filter(e=>e.title&&/^https?:\\/\\//i.test(e.audioUrl))
  return NextResponse.json({episodes},{headers:{'Cache-Control':'public, s-maxage=900, stale-while-revalidate=3600'}})
 }catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Podcast feed unavailable',episodes:[]},{status:502})}
}
