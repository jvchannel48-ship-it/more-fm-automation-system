import {NextResponse} from 'next/server'

const FEEDS:Record<string,string>={
 'ka-istorya':'https://anchor.fm/s/f85b57b8/podcast/rss',
 'kwentong-bayan':'https://anchor.fm/s/fb4f6874/podcast/rss',
 'papa-dudut':'https://anchor.fm/s/690e1334/podcast/rss',
 'mga-katas-ng-nakalipas':'https://anchor.fm/s/105578c98/podcast/rss',
 'dear-mor':'https://anchor.fm/s/235ba838/podcast/rss',
 'dzrh-gabi-ng-lagim':'https://anchor.fm/s/fc1e6a34/podcast/rss',
 'tv-patrol':'https://omny.fm/shows/tv-patrol/playlists/podcast.rss',
 'dear-love':'https://anchor.fm/s/105577e24/podcast/rss',
 'raqis-secret-files':'https://anchor.fm/s/10557a1b0/podcast/rss',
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
 'kilabot':'https://anchor.fm/s/111371998/podcast/rss'
}
const OFFICIAL:Record<string,string>={}
function decode(value:string){return value.replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'").trim()}
async function artworkFor(url:string,html=false){
 try{
  const r=await fetch(url,{headers:{'User-Agent':'YSFM1071-PodcastArtwork/1.0','Accept':html?'text/html':'application/rss+xml, application/xml, text/xml'},next:{revalidate:3600},signal:AbortSignal.timeout(5000)})
  if(!r.ok)return ''
  const body=await r.text()
  const match=html
   ?(body.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)/i)||body.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i))
   :(body.match(/<itunes:image\b[^>]*href=["']([^"']+)["']/i)||body.match(/<image>[\s\S]*?<url>([\s\S]*?)<\/url>[\s\S]*?<\/image>/i))
  const image=decode(match?.[1]||'')
  return /^https:\/\//i.test(image)?image:''
 }catch{return ''}
}
export async function GET(){const entries=await Promise.all([...Object.entries(FEEDS).map(async([id,url])=>[id,await artworkFor(url)] as const),...Object.entries(OFFICIAL).map(async([id,url])=>[id,await artworkFor(url,true)] as const)]);const artwork=Object.fromEntries(entries.filter(([,url])=>url));return NextResponse.json({artwork},{headers:{'Cache-Control':'public, s-maxage=3600, stale-while-revalidate=86400'}})}
