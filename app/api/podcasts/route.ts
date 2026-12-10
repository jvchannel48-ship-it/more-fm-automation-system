import {NextResponse} from 'next/server'

const FEEDS:Record<string,string>={
 'ka-istorya':'https://anchor.fm/s/f85b57b8/podcast/rss',
 'kwentong-bayan':'https://anchor.fm/s/fb4f6874/podcast/rss',
 'papa-dudut':'https://anchor.fm/s/690e1334/podcast/rss',
 'mga-katas-ng-nakalipas':'https://anchor.fm/s/105578c98/podcast/rss',
 'dear-mor':'https://anchor.fm/s/235ba838/podcast/rss',
 'dzrh-gabi-ng-lagim':'https://anchor.fm/s/fc1e6a34/podcast/rss',
 'tv-patrol':'https://omny.fm/shows/tv-patrol/playlists/podcast.rss',
 'creepymc-pancit':'https://anchor.fm/s/ff0f657c/podcast/rss',
 'kwentong-takipsilim':'https://feeds.acast.com/public/shows/63338ade10e711001476321b',
 'dieem-stories':'https://anchor.fm/s/98802d8c/podcast/rss',
 'podserye':'https://anchor.fm/s/10d1451f0/podcast/rss',
 'kwentong-callroom':'https://anchor.fm/s/8f73b010/podcast/rss',
 '24-oras-podcast':'https://feeds.acast.com/public/shows/685d292847311de1b6e0e89a',
 'paano-ba-to':'https://anchor.fm/s/4a92ab54/podcast/rss',
 'tambalan-podcast':'https://feeds.acast.com/public/shows/65e1ebf9dd3dcf001660f201',
 'machong-chismisan':'https://feeds.acast.com/public/shows/66120cf862e1bc00163373f9',
 'pi-podcast':'https://anchor.fm/s/33bab0e8/podcast/rss',
 'linya-linya':'https://anchor.fm/s/1ae5a9b0/podcast/rss',
 'kwentuhan-sessions':'https://anchor.fm/s/4195420/podcast/rss',
 'kwentujuan':'https://anchor.fm/s/11122d870/podcast/rss',
 'podkapoy':'https://www.spreaker.com/show/7065053/episodes/feed',
 'ang-ninuno':'https://anchor.fm/s/eaed83bc/podcast/rss',
 'panaghoy':'https://anchor.fm/s/10cdf0950/podcast/rss',
 'kilabot':'https://anchor.fm/s/111371998/podcast/rss',
 'dear-love':'https://anchor.fm/s/105577e24/podcast/rss',
 'raqis-secret-files':'https://anchor.fm/s/10557a1b0/podcast/rss'
}
const OFFICIAL:Record<string,string>={
}
function decode(value:string){return value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').trim()}
function tag(xml:string,name:string){const safe=name.replace(':','\\:');const m=xml.match(new RegExp('<'+safe+'(?:\\s[^>]*)?>([\\s\\S]*?)<\\/'+safe+'>','i'));return m?decode(m[1]):''}
export async function GET(request:Request){
 const id=new URL(request.url).searchParams.get('show')||''
 const feed=FEEDS[id]||''
 const officialUrl=OFFICIAL[id]
 if(!feed&&officialUrl){try{const response=await fetch(officialUrl,{headers:{'User-Agent':'YSFM1071-PodcastReader/1.0'},next:{revalidate:3600},signal:AbortSignal.timeout(12000)});const html=response.ok?await response.text():'';const imageMatch=html.match(/<meta[^>]+property=[\"']og:image[\"'][^>]+content=[\"']([^\"']+)/i)||html.match(/<meta[^>]+content=[\"']([^\"']+)[\"'][^>]+property=[\"']og:image[\"']/i);return NextResponse.json({episodes:[],image:decode(imageMatch?.[1]||''),officialUrl},{headers:{'Cache-Control':'public, s-maxage=3600, stale-while-revalidate=86400'}})}catch{return NextResponse.json({episodes:[],image:'',officialUrl})}}
 const offset=Math.max(0,Number(new URL(request.url).searchParams.get('offset')||0)||0)
 if(!feed)return NextResponse.json({episodes:[]},{status:200})
 try{
  const response=await fetch(feed,{headers:{'User-Agent':'YSFM1071-PodcastReader/1.0','Accept':'application/rss+xml, application/xml, text/xml'},next:{revalidate:900},signal:AbortSignal.timeout(15000)})
  if(!response.ok)throw new Error('Podcast feed returned '+response.status)
  const xml=await response.text()
  const blocks=xml.match(/<item(?:\s[^>]*)?>[\s\S]*?<\/item>/gi)||[]
    const imageMatch=xml.match(/<itunes:image\b[^>]*href=[\"']([^\"']+)[\"']/i)||xml.match(/<image>[\s\S]*?<url>([\s\S]*?)<\/url>[\s\S]*?<\/image>/i)
  const image=decode(imageMatch?.[1]||'')
  const episodes=blocks.slice(offset,offset+150).map(item=>{
   const enclosure=item.match(/<enclosure\b[^>]*url=["']([^"']+)["'][^>]*>/i)
   const media=item.match(/<(?:media:content|content)\b[^>]*(?:url|href)=["']([^"']+)["'][^>]*>/i)
   const audioUrl=decode(enclosure?.[1]||media?.[1]||'')
   return {title:tag(item,'title'),audioUrl,published:tag(item,'pubDate'),duration:tag(item,'itunes:duration'),description:tag(item,'description')}
  }).filter(e=>e.title&&/^https?:\/\//i.test(e.audioUrl))
  return NextResponse.json({episodes,image:/^https?:\/\//i.test(image)?image:''},{headers:{'Cache-Control':'public, s-maxage=900, stale-while-revalidate=3600'}})
 }catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Podcast feed unavailable',episodes:[]},{status:502})}
}
