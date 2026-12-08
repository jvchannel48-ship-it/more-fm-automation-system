import {NextResponse} from 'next/server'

const FEEDS:Record<string,string>={
 'papa-dudut':'https://anchor.fm/s/690e1334/podcast/rss',
 'papa-dudut-stories':'https://anchor.fm/s/f85ab1b4/podcast/rss',
 'dear-mor':'https://anchor.fm/s/235ba838/podcast/rss',
 'dzrh-gabi-ng-lagim':'https://anchor.fm/s/fc1e6a34/podcast/rss',
 'tv-patrol':'https://omny.fm/shows/tv-patrol/playlists/podcast.rss',
 'dear-love':'https://anchor.fm/s/9a8d9a80/podcast/rss',
 'raqis-secret-files':'https://anchor.fm/s/10557a1b0/podcast/rss'
}
function decode(value:string){return value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').trim()}
function tag(xml:string,name:string){const safe=name.replace(':','\\:');const m=xml.match(new RegExp('<'+safe+'(?:\\s[^>]*)?>([\\s\\S]*?)<\\/'+safe+'>','i'));return m?decode(m[1]):''}
export async function GET(request:Request){
 const id=new URL(request.url).searchParams.get('show')||''
 const feed=FEEDS[id]
 const offset=Math.max(0,Number(new URL(request.url).searchParams.get('offset')||0)||0)
 if(!feed)return NextResponse.json({episodes:[]},{status:200})
 try{
  const response=await fetch(feed,{headers:{'User-Agent':'YSFM1071-PodcastReader/1.0','Accept':'application/rss+xml, application/xml, text/xml'},next:{revalidate:900},signal:AbortSignal.timeout(15000)})
  if(!response.ok)throw new Error('Podcast feed returned '+response.status)
  const xml=await response.text()
  const blocks=xml.match(/<item(?:\s[^>]*)?>[\s\S]*?<\/item>/gi)||[]
  const imageMatch=xml.match(/<itunes:image\\b[^>]*href=[\"']([^\"']+)[\"']/i)||xml.match(/<image>[\\s\\S]*?<url>([\\s\\S]*?)<\\/url>[\\s\\S]*?<\\/image>/i)
  const image=decode(imageMatch?.[1]||'')
  const episodes=blocks.slice(offset,offset+150).map(item=>{
   const enclosure=item.match(/<enclosure\b[^>]*url=["']([^"']+)["'][^>]*>/i)
   const media=item.match(/<(?:media:content|content)\b[^>]*(?:url|href)=["']([^"']+)["'][^>]*>/i)
   const audioUrl=decode(enclosure?.[1]||media?.[1]||'')
   return {title:tag(item,'title'),audioUrl,published:tag(item,'pubDate'),duration:tag(item,'itunes:duration'),description:tag(item,'description')}
  }).filter(e=>e.title&&/^https?:\/\//i.test(e.audioUrl))
  return NextResponse.json({episodes,image:/^https?:\\/\\//i.test(image)?image:''},{headers:{'Cache-Control':'public, s-maxage=900, stale-while-revalidate=3600'}})
 }catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Podcast feed unavailable',episodes:[]},{status:502})}
}
