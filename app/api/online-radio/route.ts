import { NextResponse } from 'next/server'
export const dynamic='force-dynamic'
export const revalidate=0
type RadioStation={stationuuid:string;name:string;url_resolved:string;homepage?:string;favicon?:string;country?:string;language?:string;codec?:string;bitrate?:number;votes?:number}
export async function GET(request:Request){
  const query=new URL(request.url).searchParams.get('q')?.trim().slice(0,80)||''
  const params=new URLSearchParams({limit:'100',hidebroken:'true',order:'clickcount',reverse:'true',countrycode:'PH'})
  if(query)params.set('name',query)
  try{
    const response=await fetch('https://all.api.radio-browser.info/json/stations/search?'+params.toString(),{headers:{'User-Agent':'HomeRadioPhilippines/1.0','Accept':'application/json'},cache:'no-store',signal:AbortSignal.timeout(12000)})
    if(!response.ok)throw new Error('Radio directory is temporarily unavailable.')
    let stations=(await response.json()) as RadioStation[]
    if(query&&stations.length===0){
      const globalParams=new URLSearchParams({name:query,limit:'100',hidebroken:'true',order:'clickcount',reverse:'true'})
      const fallback=await fetch('https://all.api.radio-browser.info/json/stations/search?'+globalParams.toString(),{headers:{'User-Agent':'HomeRadioPhilippines/1.0','Accept':'application/json'},cache:'no-store',signal:AbortSignal.timeout(12000)})
      if(fallback.ok)stations=(await fallback.json()) as RadioStation[]
    }
    const safe=stations.filter(s=>s.stationuuid&&s.name&&typeof s.url_resolved==='string'&&s.url_resolved.startsWith('https://')).slice(0,100).map(s=>({id:s.stationuuid,name:s.name,streamUrl:s.url_resolved,homepage:s.homepage||'',favicon:s.favicon||'',country:s.country||'',language:s.language||'',codec:s.codec||'',bitrate:Number(s.bitrate)||0,votes:Number(s.votes)||0}))
    return NextResponse.json({stations:safe,count:safe.length},{headers:{'Cache-Control':'public, s-maxage=60, stale-while-revalidate=300'}})
  }catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Could not load online radio stations.',stations:[]},{status:502})}
}
