import 'server-only'
import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'node:crypto'
import { readJson, writeJson } from './storage'

const GRAPH = 'https://graph.facebook.com/v27.0'
const CONFIG = 'station/facebook-page.json'
const PENDING = 'station/facebook-pending.json'
type Page = { id:string; name:string; encryptedToken:string }
type Config = { connected:boolean; pageId?:string; pageName?:string; encryptedToken?:string; enabled:boolean; intervalMinutes:number; lastPostedAt:number; lastTrackUid?:string; lastPostId?:string; lastError?:string }
const defaults:Config={connected:false,enabled:false,intervalMinutes:15,lastPostedAt:0}
function key(){const raw=process.env.FACEBOOK_TOKEN_ENCRYPTION_KEY||process.env.ADMIN_SECRET;if(!raw)throw new Error('Set FACEBOOK_TOKEN_ENCRYPTION_KEY in Vercel');return createHmac('sha256','ysfm-facebook-token-v1').update(raw).digest()}
export function encryptToken(value:string){const iv=randomBytes(12);const cipher=createCipheriv('aes-256-gcm',key(),iv);const encrypted=Buffer.concat([cipher.update(value,'utf8'),cipher.final()]);return [iv.toString('base64url'),cipher.getAuthTag().toString('base64url'),encrypted.toString('base64url')].join('.')}
export function decryptToken(value:string){const [iv,tag,data]=value.split('.');const decipher=createDecipheriv('aes-256-gcm',key(),Buffer.from(iv,'base64url'));decipher.setAuthTag(Buffer.from(tag,'base64url'));return Buffer.concat([decipher.update(Buffer.from(data,'base64url')),decipher.final()]).toString('utf8')}
export async function getFacebookConfig():Promise<Config>{return {...defaults,...await readJson<Partial<Config>>(CONFIG,{})}}
export async function saveFacebookConfig(value:Config){await writeJson(CONFIG,value)}
export async function savePendingPages(pages:Page[],expiresAt:number){await writeJson(PENDING,{pages,expiresAt})}
export async function getPendingPages(){const value=await readJson<{pages:Page[];expiresAt:number}>(PENDING,{pages:[],expiresAt:0});return value.expiresAt>Date.now()?value.pages:[]}
export async function clearPendingPages(){await writeJson(PENDING,{pages:[],expiresAt:0})}
export async function graphGet(path:string,token:string){const url=new URL(GRAPH+path);url.searchParams.set('access_token',token);const response=await fetch(url,{cache:'no-store'});const data=await response.json();if(!response.ok||data.error)throw new Error(data.error?.message||'Meta Graph API request failed');return data}
export async function graphPost(path:string,token:string,params:Record<string,string>){const body=new URLSearchParams({...params,access_token:token});const response=await fetch(GRAPH+path,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body,cache:'no-store'});const data=await response.json();if(!response.ok||data.error)throw new Error(data.error?.message||'Meta publishing failed');return data}
export { CONFIG }
