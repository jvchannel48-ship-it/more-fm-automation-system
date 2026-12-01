import {NextResponse} from 'next/server'
import {randomUUID} from 'node:crypto'
import {currentUser} from '@/lib/account-auth'
import {readJson,writeJson,uploadPublicImage} from '@/lib/storage'
type Account={id:string;name:string;email:string;hash:string;salt:string;avatarUrl?:string;createdAt:string;subscription?:{plan:string;expiresAt:string|null}}
const PATH='accounts/ysfm-users.json'
export async function POST(req:Request){
 const user=await currentUser()
 if(!user)return NextResponse.json({error:'Mag-login muna.'},{status:401})
 try{
  const form=await req.formData()
  const file=form.get('avatar')
  if(!(file instanceof File)||!file.size)return NextResponse.json({error:'Pumili ng profile image.'},{status:400})
  if(file.size>2*1024*1024)return NextResponse.json({error:'Profile image hanggang 2MB lang.'},{status:413})
  if(!['image/jpeg','image/png','image/webp'].includes(file.type))return NextResponse.json({error:'JPG, PNG o WebP lang.'},{status:400})
  const accounts=await readJson<Account[]>(PATH,[])
  const account=accounts.find(a=>a.id===user.id)
  if(!account)return NextResponse.json({error:'Account not found.'},{status:404})
  const ext=file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg'
  const avatarUrl=await uploadPublicImage(`avatars/${user.id}-${randomUUID()}.${ext}`,file)
  account.avatarUrl=avatarUrl
  await writeJson(PATH,accounts)
  return NextResponse.json({ok:true,avatarUrl})
 }catch(error){
  console.error('[morefm] profile avatar upload failed',error)
  return NextResponse.json({error:'Hindi ma-save ang profile picture. Check Supabase Storage credentials.'},{status:500})
 }
}
