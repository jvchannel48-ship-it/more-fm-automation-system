import {NextResponse} from 'next/server'

export const runtime='nodejs'
export const dynamic='force-dynamic'
const ALLOWED_HOSTS=[
 'anchor.fm','omny.fm','megaphone.fm','traffic.megaphone.fm','podtrac.com','dts.podtrac.com',
 'simplecast.com','cdn.simplecast.com','rss.com','media.rss.com','buzzsprout.com','libsyn.com',
 'traffic.libsyn.com','transistor.fm','acast.com','feeds.acast.com','content.acast.com',
 'soundcloud.com','sndcdn.com','feeds.soundcloud.com','spotifycdn.com','podbean.com','cdn.podbean.com',
 'captivate.fm','spreaker.com','pinecast.com','art19.com','bunnycdn.com','pdcn.co','chtbl.com',
 'storage.googleapis.com','amazonaws.com','cloudfront.net','akamaized.net','akamaiedge.net',
 'fastly.net','simplecastaudio.com','megaphone.fm','omnycontent.com','omny.fm','libsyn.com',
 'podigee.com','podigee-cdn.net','transistor.fm','acast.com','audacy.com','cumulus.com'
]
const allowed=(host:string)=>ALLOWED_HOSTS.some(domain=>host===domain||host.endsWith('.'+domain))
const privateHost=(host:string)=>host==='localhost'||host.endsWith('.localhost')||host==='::1'||host.startsWith('127.')||host.startsWith('10.')||host.startsWith('192.168.')||/^172\.(1[6-9]|2\d|3[01])\./.test(host)||host==='0.0.0.0'
export async function GET(request:Request){
 let upstream:Response|undefined
 try{
  const incoming=new URL(request.url)
  const raw=incoming.searchParams.get('url')||''
  const target=new URL(raw)
  if(target.protocol!=='https:'||!allowed(target.hostname)||privateHost(target.hostname))return NextResponse.json({error:'This podcast audio host is not supported for secure playback or download.'},{status:400})
  const range=request.headers.get('range')
  const requestHeaders=new Headers({'User-Agent':'YSFM1071-PodcastPlayer/1.2','Accept':'audio/*,application/octet-stream;q=0.9,*/*;q=0.1'})
  if(range)requestHeaders.set('Range',range)
  upstream=await fetch(target.toString(),{headers:requestHeaders,signal:AbortSignal.timeout(300000),redirect:'follow',cache:'no-store'})
  if(!upstream.ok||!upstream.body)return NextResponse.json({error:'The podcast publisher could not provide this audio file (HTTP '+upstream.status+'). The source may require publisher access or may be temporarily unavailable.'},{status:502})
  const finalUrl=new URL(upstream.url)
  if(finalUrl.protocol!=='https:'||!allowed(finalUrl.hostname)||privateHost(finalUrl.hostname)){await upstream.body.cancel();return NextResponse.json({error:'The publisher redirected to an unsupported audio host.'},{status:502})}
  const type=(upstream.headers.get('content-type')||'application/octet-stream').split(';')[0].trim().toLowerCase()
  if(!type.startsWith('audio/')&&!['application/octet-stream','binary/octet-stream','application/ogg'].includes(type)){await upstream.body.cancel();return NextResponse.json({error:'The publisher response is not an audio file ('+type+').'}, {status:415})}
  const playMode=incoming.searchParams.get('play')==='1'
  const headers=new Headers({
   'Content-Type':type,
   'Cache-Control':'no-store',
   'Content-Disposition':playMode?'inline; filename="ysfm-podcast-audio"':'attachment; filename="ysfm-podcast-audio"',
   'X-Content-Type-Options':'nosniff',
   'Accept-Ranges':upstream.headers.get('accept-ranges')||'bytes'
  })
  for(const name of ['content-length','content-range','last-modified','etag']){const value=upstream.headers.get(name);if(value)headers.set(name,value)}
  return new Response(upstream.body,{status:upstream.status===206?206:200,headers})
 }catch(error){
  try{await upstream?.body?.cancel()}catch{}
  return NextResponse.json({error:error instanceof Error?error.message:'Podcast audio request failed.'},{status:502})
 }
}
