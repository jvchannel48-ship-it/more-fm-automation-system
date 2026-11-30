import 'server-only'
import {createHmac,timingSafeEqual} from 'node:crypto'
import {cookies} from 'next/headers'
const COOKIE='ysfm_session'
const secret=process.env.AUTH_SECRET||process.env.BLOB_READ_WRITE_TOKEN||'ysfm-development-session-secret-change-before-production'
export type SessionUser={id:string;name:string;email:string}
function sign(value:string){return createHmac('sha256',secret).update(value).digest('base64url')}
export function makeSession(user:SessionUser){const payload=Buffer.from(JSON.stringify({...user,exp:Date.now()+30*24*60*60*1000})).toString('base64url');return payload+'.'+sign(payload)}
export function verifySession(token:string):SessionUser|null{try{const [payload,signature]=token.split('.');if(!payload||!signature)return null;const expected=Buffer.from(sign(payload));const actual=Buffer.from(signature);if(expected.length!==actual.length||!timingSafeEqual(expected,actual))return null;const data=JSON.parse(Buffer.from(payload,'base64url').toString());if(!data.exp||data.exp<Date.now()||!data.id||!data.email||!data.name)return null;return {id:data.id,name:data.name,email:data.email}}catch{return null}}
export async function currentUser(){const jar=await cookies();const token=jar.get(COOKIE)?.value;return token?verifySession(token):null}
export function sessionCookie(token:string){return {name:COOKIE,value:token,httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax' as const,path:'/',maxAge:30*24*60*60}}
export function clearSessionCookie(){return {name:COOKIE,value:'',httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax' as const,path:'/',maxAge:0}}
