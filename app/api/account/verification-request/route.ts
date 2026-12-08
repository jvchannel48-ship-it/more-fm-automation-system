import {NextResponse} from 'next/server'
import {readJson,writeJson} from '@/lib/storage'
import {currentUser} from '@/lib/account-auth'
type Account={id?:string;name:string;email?:string;verifiedBadge?:boolean}
const PATH='accounts/ysfm-users.json'
export async function POST(){const user=await currentUser();if(!user)return NextResponse.json({error:'Please log in.'},{status:401});const accounts=await readJson<Account[]>(PATH,[]);const account=accounts.find(x=>x.id===user.id);if(!account)return NextResponse.json({error:'Account not found.'},{status:404});account.verifiedBadge=true;await writeJson(PATH,accounts);return NextResponse.json({ok:true,verifiedBadge:true,message:'Your free blue verification badge is active. No approval or payment required.'})}
