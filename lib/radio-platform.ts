export const RADIO_SUPABASE_URL='https://rmpsxaxchzhxzzkauskl.supabase.co'
export const RADIO_SUPABASE_KEY='sb_publishable_mMzXASkcJH02SmqkZE28iw_PObZDv37'
export type RadioSession={access_token:string;refresh_token:string;user:{id:string;email:string}}
export const getRadioSession=():RadioSession|null=>{try{return JSON.parse(localStorage.getItem('ysfm-radio-session-v1')||'null')}catch{return null}}
export const setRadioSession=(s:RadioSession|null)=>{if(s)localStorage.setItem('ysfm-radio-session-v1',JSON.stringify(s));else localStorage.removeItem('ysfm-radio-session-v1')}
export async function radioAuth(email:string,password:string,mode:'signup'|'login'){const path=mode==='signup'?'/auth/v1/signup':'/auth/v1/token?grant_type=password';const r=await fetch(RADIO_SUPABASE_URL+path,{method:'POST',headers:{'Content-Type':'application/json',apikey:RADIO_SUPABASE_KEY},body:JSON.stringify({email,password})});const d=await r.json();if(!r.ok)throw new Error(d.msg||d.message||d.error_description||d.error||'Authentication failed');if(!d.access_token)throw new Error('Check your email to confirm your account, then sign in.');const session={access_token:d.access_token,refresh_token:d.refresh_token,user:d.user};setRadioSession(session);return session as RadioSession}
let refreshInFlight: Promise<RadioSession|null> | null = null

async function refreshRadioSession(current: RadioSession): Promise<RadioSession|null> {
  if (refreshInFlight) return refreshInFlight
  refreshInFlight = (async () => {
    try {
      const response = await fetch(RADIO_SUPABASE_URL + '/auth/v1/token?grant_type=refresh_token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: RADIO_SUPABASE_KEY },
        body: JSON.stringify({ refresh_token: current.refresh_token }),
      })
      const data = await response.json()
      if (!response.ok || !data.access_token || !data.refresh_token || !data.user) {
        setRadioSession(null)
        return null
      }
      const next: RadioSession = {
        access_token: data.access_token,
        refresh_token: data.refresh_token,
        user: { id: data.user.id, email: data.user.email },
      }
      setRadioSession(next)
      return next
    } catch {
      return null
    } finally {
      refreshInFlight = null
    }
  })()
  return refreshInFlight
}

export async function radioRest(path:string,options:RequestInit={},token?:string){
  const initialSession = getRadioSession()
  let accessToken = token || initialSession?.access_token
  const send = (jwt?: string) => {
    const headers:Record<string,string>={apikey:RADIO_SUPABASE_KEY,'Content-Type':'application/json',Prefer:'return=representation',...(options.headers as Record<string,string>||{})}
    if(jwt) headers.Authorization='Bearer '+jwt
    return fetch(RADIO_SUPABASE_URL+'/rest/v1/'+path,{...options,headers})
  }
  let r = await send(accessToken)
  if (r.status === 401 && initialSession && accessToken === initialSession.access_token) {
    const refreshed = await refreshRadioSession(initialSession)
    if (refreshed) {
      accessToken = refreshed.access_token
      r = await send(accessToken)
    } else {
      throw new Error('Your station-owner session has expired. Please sign in again to refresh access.')
    }
  }
  const body=await r.text()
  let data:any=null
  try{data=body?JSON.parse(body):null}catch{data=body}
  if(!r.ok) throw new Error(data?.message||data?.details||data?.hint||'Radio station request failed ('+r.status+')')
  return data
}
export async function uploadRadioLogo(file:File,userId:string){const ext=(file.type.split('/')[1]||'png').replace('jpeg','jpg');const path=userId+'/'+crypto.randomUUID()+'.'+ext;const session=getRadioSession();const r=await fetch(RADIO_SUPABASE_URL+'/storage/v1/object/radio-station-logos/'+path,{method:'POST',headers:{apikey:RADIO_SUPABASE_KEY,Authorization:'Bearer '+session?.access_token,'Content-Type':file.type,'x-upsert':'false'},body:file});if(!r.ok){const d=await r.json().catch(()=>({}));throw new Error(d.message||'Logo upload failed')}return RADIO_SUPABASE_URL+'/storage/v1/object/public/radio-station-logos/'+path}
