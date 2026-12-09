import {NextResponse} from 'next/server'

export const runtime='nodejs'
export const dynamic='force-dynamic'
const ALLOWED_HOSTS=[
 'anchor.fm','omny.fm','megaphone.fm','traffic.megaphone.fm','podtrac.com','dts.podtrac.com',
 'simplecast.com','cdn.simplecast.com','rss.com','media.rss.com','buzzsprout.com','libsyn.com',
 'traffic.libsyn.com','transistor.fm','acast.com','feeds.acast.com','content.acast.com',
 'soundcloud.com','sndcdn.com','feeds.soundcloud.com','spotifycdn.com','podbean.com','cdn.podbean.com',
 'captivate.fm','spreaker.com','pinecast.com','art19.com','bunnycdn.com','pdcn.co','chtbl.com',
 'storage.googleapis.com','amazonaws.com'
]
const allowed=(host:string)=>ALLOWED_HOSTS.some(domain=>host===domain||host.endsWith('.'+domain))
const privateHost=(host:string)=>host==='localhost'||host.endsWith('.localhost')||host==='::1'||host.startsWith('127.')||host.startsWith('10.')||host.startsWith('192.168.')||/^172\.(1[6-9]|2\d|3[01])\./.test(host)||host==='0.0.0.0'
export async function GET(request:Request){
 try{
  const raw=new URL(request.url).searchParams.get('url')||''
  const target=new URL(raw)
  if(target.protocol!=='https:'||!allowed(target.hostname)||privateHost(target.hostname))return NextResponse.json({error:'This podcast audio host is not supported for secure downloads.'},{status:400})
  const upstream=await fetch(target.toString(),{headers:{'User-Agent':'YSFM1071-PodcastDownloader/1.1','Accept':'audio/*,application/octet-stream;q=0.9,*/*;q=0.1'},signal:AbortSignal.timeout(300000),redirect:'follow',cache:'no-store'})
  if(!upstream.ok||!upstream.body)return NextResponse.json({error:'The podcast publisher could not provide this audio file (HTTP '+upstream.status+'). Try another episode.'},{status:502})
  const finalUrl=new URL(upstream.url)
  if(finalUrl.protocol!=='https:'||!allowed(finalUrl.hostname)||privateHost(finalUrl.hostname)){await upstream.body.cancel();return NextResponse.json({error:'The publisher redirected to an unsupported audio host.'},{status:502})}
  const type=(upstream.headers.get('content-type')||'application/octet-stream').split(';')[0].trim().toLowerCase()
  if(!type.startsWith('audio/')&&!['application/octet-stream','binary/octet-stream','application/ogg'].includes(type)){await upstream.body.cancel();return NextResponse.json({error:'The publisher response is not an audio file ('+type+').'}, {status:415})}
  const headers=new Headers({'Content-Type':type,'Cache-Control':'no-store','Content-Disposition':'attachment; filename="ysfm-podcast-audio"','X-Content-Type-Options':'nosniff'})
  const length=upstream.headers.get('content-length');if(length)headers.set('Content-Length',length)
  return new Response(upstream.body,{status:200,headers})
 }catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Podcast download request failed.'},{status:502})}
}
