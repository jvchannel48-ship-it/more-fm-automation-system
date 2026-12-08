import {NextResponse} from 'next/server'
import {randomUUID} from 'node:crypto'
import {readJson,writeJson} from '@/lib/storage'
import {currentUser} from '@/lib/account-auth'
type Account={id?:string;name:string;email?:string;verifiedBadge?:boolean}
type RequestItem={id:string;userId:string;name:string;email:string;amount:450;status:'pending'|'approved'|'rejected';createdAt:string}
const PATH='accounts/ysfm-users.json',REQUESTS='accounts/ysfm-verification-requests.json'
export async function POST(){const user=await currentUser();if(!user)return NextResponse.json({error:'Mag-login muna para mag-request ng verification.'},{status:401});const accounts=await readJson<Account[]>(PATH,[]);const account=accounts.find(x=>x.id===user.id);if(!account)return NextResponse.json({error:'Account not found.'},{status:404});if(account.verifiedBadge)return NextResponse.json({ok:true,message:'Verified na ang profile mo.'});const requests=await readJson<RequestItem[]>(REQUESTS,[]);const existing=requests.find(x=>x.userId===user.id&&x.status==='pending');if(existing)return NextResponse.json({ok:true,pending:true,message:'May pending verification request ka na.'});requests.push({id:randomUUID(),userId:user.id,name:account.name,email:user.email,amount:450,status:'pending',createdAt:new Date().toISOString()});await writeJson(REQUESTS,requests);return NextResponse.json({ok:true,pending:true,message:'Na-submit ang ₱450 verification request. Hintayin ang admin payment verification bago lumabas ang blue badge.'})}
