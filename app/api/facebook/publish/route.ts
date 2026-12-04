import {NextResponse} from 'next/server'
import {getFacebookConfig,saveFacebookConfig,decryptToken,graphPost} from '@/lib/facebook'
import {getNowPlaying} from '@/lib/station'
export const dynamic='force-dynamic'
export const maxDuration=60
export async function GET(request:Request){
 const secret=process.env.CRON_SECRET
 if(!secret||request.headers.get('authorization')!=='Bearer '+secret)return NextResponse.json({error:'Unauthorized'},{status:401})
 const config=await getFacebookConfig()
 if(!config.connected||!config.enabled||!config.pageId||!config.encryptedToken)return NextResponse.json({skipped:true,reason:'Facebook posting is disabled or disconnected'})
 const now=Date.now();if(now-config.lastPostedAt<config.intervalMinutes*60_000-30_000)return NextResponse.json({skipped:true,reason:'Posting interval has not elapsed'})
 try{
  const station=await getNowPlaying();const track=station.tracks.find(t=>now>=t.startAt&&now<t.startAt+t.duration*1000&&!t.liveStream)
  if(!track||!track.title||!track.artist)return NextResponse.json({skipped:true,reason:'No music track is currently playing'})
  if(track.uid===config.lastTrackUid)return NextResponse.json({skipped:true,reason:'This track was already posted'})
  const apiKey=process.env.YOUTUBE_API_KEY;if(!apiKey)throw new Error('YOUTUBE_API_KEY is not configured in Vercel.')
  const ytUrl=new URL('https://www.googleapis.com/youtube/v3/search');ytUrl.searchParams.set('part','snippet');ytUrl.searchParams.set('type','video');ytUrl.searchParams.set('maxResults','1');ytUrl.searchParams.set('q',track.artist+' '+track.title+' official audio');ytUrl.searchParams.set('key',apiKey)
  const ytRes=await fetch(ytUrl,{cache:'no-store'});const yt=await ytRes.json()
  if(!ytRes.ok||!yt.items?.[0]?.id?.videoId)throw new Error('YouTube search did not return a matching video.')
  const videoUrl='https://www.youtube.com/watch?v='+yt.items[0].id.videoId
  const message='🎵 YS FM 107.1 — NOW PLAYING\n'+track.title+' — '+track.artist+'\n\n▶ Listen on YouTube: '+videoUrl+'\nYour Home of Romantic Music'
  const result=await graphPost('/'+config.pageId+'/feed',decryptToken(config.encryptedToken),{message,link:videoUrl})
  await saveFacebookConfig({...config,lastPostedAt:now,lastTrackUid:track.uid,lastPostId:String(result.id||''),lastError:undefined})
  return NextResponse.json({ok:true,postId:result.id,track:track.title,videoUrl})
 }catch(error){const message=error instanceof Error?error.message:'Automatic Facebook posting failed';await saveFacebookConfig({...config,lastError:message});console.error('[ysfm-facebook]',message);return NextResponse.json({error:message},{status:502})}
}
