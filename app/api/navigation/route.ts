import {NextResponse} from 'next/server'
import {isAdmin} from '@/lib/auth'
import {readJson,writeJson} from '@/lib/storage'
export const dynamic='force-dynamic'
const PATH='station/navigation.json'
const defaults={home:{enabled:true,notFound:false},midioke:{enabled:true,notFound:false},'daily-trivia':{enabled:true,notFound:false},'discover-all':{enabled:true,notFound:false},profile:{enabled:true,notFound:false},info:{enabled:true,notFound:false}}
type Config=typeof defaults
function clean(value:any):Config{const out:any={};for(const key of Object.keys(defaults) as (keyof Config)[]){const v=value?.[key];out[key]={enabled:typeof v?.enabled==='boolean'?v.enabled:true,notFound:typeof v?.notFound==='boolean'?v.notFound:false}}return out as Config}
export async function GET(){return NextResponse.json(clean(await readJson(PATH,defaults)))}
export async function PUT(req:Request){if(!await isAdmin())return NextResponse.json({error:'Unauthorized'},{status:401});try{const value=clean(await req.json());await writeJson(PATH,value);return NextResponse.json(value)}catch{return NextResponse.json({error:'Navigation settings could not be saved.'},{status:500})}}
