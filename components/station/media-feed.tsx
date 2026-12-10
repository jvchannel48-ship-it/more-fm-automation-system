'use client'
import {useEffect,useRef,useState} from 'react'
import {Share2,ImagePlus,Verified,MoreHorizontal,MessageCircle,Loader2} from 'lucide-react'
import {Button} from '@/components/ui/button'

const reactions=['like','love','haha','wow','sad','angry'] as const
type Reaction=typeof reactions[number]
const labels:Record<Reaction,string>={like:'Like',love:'Love',haha:'Haha',wow:'Wow',sad:'Sad',angry:'Angry'}
type Post={id:string;text:string;image?:string;createdAt:string;reactions:Record<string,number>;userReactions:Record<string,string>}
function Face({kind}:{kind:Reaction}){return <span aria-hidden="true" className={'reaction-face face-'+kind}><i className="brow left"/><i className="brow right"/><i className="eye left"/><i className="eye right"/><i className="mouth"/><i className="tear"/></span>}

export function MediaFeed(){
 const [posts,setPosts]=useState<Post[]>([])
 const [admin,setAdmin]=useState(false)
 const [text,setText]=useState('')
 const [file,setFile]=useState<File|null>(null)
 const [picker,setPicker]=useState<string|null>(null)
 const [busy,setBusy]=useState(false)
 const [visitor,setVisitor]=useState('')
 const [shareUrl,setShareUrl]=useState<string|null>(null)
 const [loading,setLoading]=useState(true)
 const [error,setError]=useState('')
 const timer=useRef<ReturnType<typeof setTimeout>|null>(null)
 const long=useRef(false)

 useEffect(()=>{
  let v=''
  try{
   v=localStorage.getItem('ysfm-visitor')||''
   if(!v){
    v=typeof crypto!=='undefined'&&'randomUUID' in crypto?crypto.randomUUID(): 'ysfm-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)
    localStorage.setItem('ysfm-visitor',v)
   }
  }catch{
   v='ysfm-guest'
  }
  setVisitor(v)
  fetch('/api/admin/session',{cache:'no-store'}).then(r=>r.json()).then(x=>setAdmin(!!x.admin)).catch(()=>{})
  refresh()
  return()=>{if(timer.current)clearTimeout(timer.current)}
 },[])

 async function refresh(){
  setLoading(true)
  try{
   const r=await fetch('/api/media/posts',{cache:'no-store',signal:AbortSignal.timeout(15000)})
   const d=await r.json()
   if(!r.ok)throw new Error(d.error||'Hindi ma-load ang Media Feed.')
   setPosts(Array.isArray(d)?d:[])
   setError('')
  }catch(e){setError(e instanceof Error?e.message:'Hindi ma-load ang Media Feed.')}
  finally{setLoading(false)}
 }

 async function publish(){
  if(busy)return
  setBusy(true);setError('')
  try{
   const f=new FormData();f.append('text',text);if(file)f.append('image',file)
   const r=await fetch('/api/media/posts',{method:'POST',body:f,signal:AbortSignal.timeout(25000)})
   const d=await r.json().catch(()=>({}))
   if(!r.ok)throw new Error(d.error||'Hindi ma-save ang post. Tingnan ang storage connection.')
   setText('');setFile(null);await refresh()
  }catch(e){setError(e instanceof Error?e.message:'Hindi ma-save ang post.')}
  finally{setBusy(false)}
 }

 async function react(id:string,type:Reaction){
  setPicker(null);setError('')
  try{
   const r=await fetch('/api/media/reaction',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({postId:id,reaction:type,visitorId:visitor}),signal:AbortSignal.timeout(12000)})
   const d=await r.json().catch(()=>({}))
   if(!r.ok)throw new Error(d.error||'Hindi ma-save ang reaction.')
   setPosts(old=>old.map(p=>p.id===id?d:p))
  }catch(e){setError(e instanceof Error?e.message:'Hindi ma-save ang reaction.')}
 }

 function pressStart(id:string){
  long.current=false
  if(timer.current)clearTimeout(timer.current)
  timer.current=setTimeout(()=>{long.current=true;setPicker(id)},430)
 }
 function pressEnd(){if(timer.current)clearTimeout(timer.current)}

 const ago=(s:string)=>{const d=Math.floor((Date.now()-new Date(s).getTime())/60000);return d<1?'Just now':d<60?d+'m ago':d<1440?Math.floor(d/60)+'h ago':Math.floor(d/1440)+'d ago'}

 return <section className="mx-auto flex w-full max-w-3xl flex-col gap-4">
  <div className="flex items-center gap-2 border-b pb-3"><div className="text-xl font-bold">YS FM Classic</div><span className="text-xs text-muted-foreground">Community Feed · 107.1</span></div>
  {admin&&<div className="flex flex-col gap-3 rounded-2xl border bg-card p-4"><div className="flex items-center gap-3"><div className="flex size-10 items-center justify-center rounded-full bg-blue-600 font-bold text-white">YS</div><div><b>YS FM CLASSIC</b><Verified className="ml-1 inline size-4 fill-blue-500 text-blue-500"/></div></div><textarea className="min-h-20 w-full resize-y bg-transparent outline-none" placeholder="What's happening on YS FM?" value={text} onChange={e=>setText(e.target.value)}/>{file&&<p className="text-sm">Selected: {file.name}</p>}<div className="flex items-center justify-between"><label className="flex cursor-pointer items-center gap-2 text-sm"><ImagePlus className="size-4"/>Photo<input className="hidden" type="file" accept="image/*" onChange={e=>setFile(e.target.files?.[0]||null)}/></label><Button disabled={busy||(!text.trim()&&!file)} onClick={publish}>{busy?'Saving…':'Post'}</Button></div></div>}
  {error&&<p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm">{error}</p>}
  {loading&&!posts.length&&<p className="flex items-center gap-2 py-4 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin"/>Loading Media Feed…</p>}
  {!loading&&!posts.length&&!error&&<p className="py-6 text-center text-sm text-muted-foreground">Wala pang post. Bumalik ulit mamaya.</p>}
  {posts.map(p=>{
   const counts=p.reactions||{}
   const total=Object.values(counts).reduce((a,b)=>a+(Number(b)||0),0)
   const mine=p.userReactions?.[visitor] as Reaction|undefined
   return <article key={p.id} className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
    <header className="flex items-center gap-3"><div className="flex size-10 items-center justify-center rounded-full bg-blue-600 font-bold text-white">YS</div><div className="flex-1"><div className="font-semibold">YS FM CLASSIC <Verified className="ml-1 inline size-4 fill-blue-500 text-blue-500"/></div><div className="text-xs text-muted-foreground">{ago(p.createdAt)} · Public</div></div><MoreHorizontal/></header>
    <p className="whitespace-pre-wrap break-words">{p.text}</p>
    {p.image&&<img src={p.image} alt="YS FM post" className="max-h-[600px] w-full rounded-xl object-cover"/>}
    <div className="flex items-center gap-2 text-xs text-muted-foreground">{reactions.filter(k=>(counts[k]||0)>0).slice(0,4).map(k=><span key={k} className="inline-flex items-center gap-1"><Face kind={k}/>{counts[k]}</span>)}<span className="ml-auto">{total} reactions</span></div>
    <div className="flex justify-around border-t pt-2">
     <div className="relative" onPointerDown={e=>{if((e.target as HTMLElement).closest('[data-reaction-picker]'))return;pressStart(p.id)}} onPointerUp={pressEnd} onPointerCancel={pressEnd} onPointerLeave={pressEnd} onContextMenu={e=>e.preventDefault()}>
      <Button variant="ghost" onClick={()=>{if(picker===p.id)return;if(long.current){long.current=false;return}react(p.id,mine||'like')}}><Face kind={mine||'like'}/><span className="ml-2">{mine?labels[mine]:'Like'}</span></Button>
      {picker===p.id&&<div data-reaction-picker="true" onPointerDown={e=>e.stopPropagation()} onPointerUp={e=>e.stopPropagation()} onClick={e=>e.stopPropagation()} className="pointer-events-auto absolute bottom-full left-0 z-50 mb-3 flex gap-2 rounded-full border bg-background p-2 shadow-2xl touch-manipulation">{reactions.map(k=><button type="button" key={k} title={labels[k]} aria-label={labels[k]} onPointerDown={e=>e.stopPropagation()} onPointerUp={e=>e.stopPropagation()} onClick={e=>{e.preventDefault();e.stopPropagation();long.current=false;react(p.id,k)}} className="rounded-full p-1 transition-transform hover:-translate-y-2 hover:scale-125"><Face kind={k}/></button>)}</div>}
     </div>
     <Button variant="ghost" onClick={async()=>{const url=location.origin+'/media/'+p.id;try{await navigator.clipboard.writeText(url)}catch{}setShareUrl(url)}}><Share2 className="mr-2 size-4"/>Share</Button>
    </div>
   </article>
  })}
  {shareUrl&&<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true"><div className="w-full max-w-sm rounded-2xl border bg-card p-5 shadow-2xl"><h2 className="text-lg font-semibold">Share YS FM post</h2><p className="mt-2 text-sm text-muted-foreground">Link copied (if clipboard permission is available).</p><div className="mt-3 break-all rounded-lg border p-3 text-sm">{shareUrl}</div><div className="mt-4 flex justify-end gap-2"><Button variant="outline" onClick={async()=>{try{await navigator.clipboard.writeText(shareUrl)}catch{}}}>Copy again</Button><Button onClick={()=>setShareUrl(null)}>Close</Button></div></div></div>}
  <style jsx global>{`
  .reaction-face{position:relative;display:inline-block;width:30px;height:30px;flex:none;border-radius:50%;background:radial-gradient(circle at 30% 22%,#fffbd4 0 5%,#ffe16a 25%,#efa51d 67%,#9b4c0b 100%);border:1px solid #a85c12;box-shadow:inset -4px -5px 6px #74370799,inset 2px 3px 5px #fff9,0 2px 4px #0007;vertical-align:middle;transform:translateZ(0)}
  .reaction-face .eye{position:absolute;top:9px;width:3px;height:5px;border-radius:50%;background:#3d210e}
  .reaction-face .eye.left{left:8px}.reaction-face .eye.right{right:8px}
  .reaction-face .brow{position:absolute;top:6px;width:6px;height:2px;border-radius:4px;background:#58300f;opacity:0}
  .reaction-face .brow.left{left:6px}.reaction-face .brow.right{right:6px}
  .reaction-face .mouth{position:absolute;left:50%;top:17px;width:10px;height:5px;transform:translateX(-50%);border-bottom:2px solid #74310e;border-radius:0 0 10px 10px}
  .face-love{background:radial-gradient(circle at 30% 20%,#fff1df,#ff8a72 42%,#bd1739 100%);box-shadow:inset -4px -5px 6px #6e102b99,inset 2px 3px 5px #fff9,0 2px 4px #0007}
  .face-love .eye{width:8px;height:8px;background:#e72f4e;clip-path:polygon(50% 100%,0 35%,10% 0,45% 0,50% 25%,60% 0,95% 0,100% 35%)}
  .face-haha .mouth{height:9px;background:#7a2416;border:1px solid #54200f;border-radius:3px 3px 9px 9px;animation:ys-laugh .45s ease-in-out infinite alternate}
  .face-wow .mouth{width:6px;height:9px;border:2px solid #74310e;border-radius:50%;background:#51220e;animation:ys-wow .7s ease-in-out infinite alternate}
  .face-sad{background:radial-gradient(circle at 30% 20%,#e9faff,#8ec9e9 45%,#3676b4 100%)}
  .face-sad .mouth{top:19px;border-bottom:0;border-top:2px solid #74310e;border-radius:10px 10px 0 0}
  .face-sad .tear{position:absolute;left:8px;top:15px;width:3px;height:6px;border-radius:50% 50% 60% 60%;background:#48b8f2;animation:ys-tear 1s ease-in infinite}
  .face-angry{background:radial-gradient(circle at 30% 20%,#ffe1a1,#ff9b36 48%,#b92b13)}
  .face-angry .brow{opacity:1;top:8px;width:8px;height:2px}
  .face-angry .brow.left{transform:rotate(22deg)}.face-angry .brow.right{transform:rotate(-22deg)}
  .face-angry .eye.left{transform:rotate(25deg)}.face-angry .eye.right{transform:rotate(-25deg)}
  .face-angry .mouth{border-bottom:0;border-top:2px solid #61200d;border-radius:10px 10px 0 0}
  [data-reaction-picker] .reaction-face{width:36px;height:36px;animation:ys-reaction-bob .55s ease-in-out infinite alternate}
  [data-reaction-picker] button:nth-child(2) .reaction-face{animation-delay:.06s}
  [data-reaction-picker] button:nth-child(3) .reaction-face{animation-delay:.12s}
  [data-reaction-picker] button:nth-child(4) .reaction-face{animation-delay:.18s}
  [data-reaction-picker] button:nth-child(5) .reaction-face{animation-delay:.24s}
  [data-reaction-picker] button:nth-child(6) .reaction-face{animation-delay:.3s}
  @keyframes ys-reaction-bob{from{transform:translateY(2px) scale(.96)}to{transform:translateY(-5px) scale(1.1)}}
  @keyframes ys-laugh{from{transform:translateX(-50%) scaleY(.8)}to{transform:translateX(-50%) scaleY(1.2)}}
  @keyframes ys-wow{from{transform:translateX(-50%) scale(.8)}to{transform:translateX(-50%) scale(1.15)}}
  @keyframes ys-tear{from{transform:translateY(0);opacity:1}to{transform:translateY(7px);opacity:.2}}
  @media(prefers-reduced-motion:reduce){[data-reaction-picker] .reaction-face,.face-haha .mouth,.face-wow .mouth,.face-sad .tear{animation:none}}
  `}</style>
 </section>
}
