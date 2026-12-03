import {NextResponse} from 'next/server'

export const dynamic='force-dynamic'
export const revalidate=0

type ArchiveDoc={identifier?:string;title?:string;year?:string}
type ArchiveFile={name?:string;format?:string;size?:string;length?:string}
type ArchiveMetadata={metadata?:Record<string,any>;files?:ArchiveFile[]}
const RIGHTS=['creativecommons.org/publicdomain/mark/1.0','creativecommons.org/publicdomain/zero/1.0','creativecommons.org/licenses/by/','creativecommons.org/licenses/by-sa/']
function hasAllowedRights(meta:Record<string,any>={}){const license=String(meta.licenseurl||meta.license||'').toLowerCase();const rights=String(meta.rights||'').toLowerCase();return RIGHTS.some(v=>license.includes(v))||rights.includes('public domain')||rights.includes('creative commons attribution')}
function playableFile(files:ArchiveFile[]=[]){return files.filter(f=>{const n=String(f.name||'').toLowerCase(),fmt=String(f.format||'').toLowerCase(),size=Number(f.size||0);return n.endsWith('.mp4')&&!n.includes('thumb')&&!n.includes('sample')&&!n.includes('preview')&&size>0&&size<=700*1024*1024&&(fmt.includes('mpeg4')||fmt.includes('h.264')||fmt.includes('unknown')||!fmt)}).sort((a,b)=>Number(b.size||0)-Number(a.size||0))[0]}
function fileUrl(id:string,name:string){return `https://archive.org/download/${encodeURIComponent(id)}/${name.split('/').map(encodeURIComponent).join('/')}`}
export async function GET(request:Request){
 try{
  const {searchParams}=new URL(request.url)
  const term=(searchParams.get('q')||'').trim().slice(0,100)
  const page=Math.max(1,Math.min(20,Number(searchParams.get('page')||1)))
  const safe=term.replace(/[+\-&|!(){}\[\]^"~*?:\\/]/g,' ').replace(/\s+/g,' ').trim()
  const query=safe?`mediatype:movies AND (collection:feature_films OR collection:classic_tv OR collection:opensource_movies) AND title:(${safe})`:'mediatype:movies AND (collection:feature_films OR collection:classic_tv OR collection:opensource_movies)'
  const url=new URL('https://archive.org/advancedsearch.php')
  url.searchParams.set('q',query);url.searchParams.append('fl[]','identifier');url.searchParams.append('fl[]','title');url.searchParams.append('fl[]','year');url.searchParams.set('rows','30');url.searchParams.set('page',String(page));url.searchParams.set('output','json');url.searchParams.append('sort[]','downloads desc')
  const response=await fetch(url,{cache:'no-store',headers:{'User-Agent':'YS-FM-107.1-Watch-Now/1.0'}})
  if(!response.ok)throw new Error('Catalog unavailable')
  const data=await response.json();const docs:ArchiveDoc[]=data?.response?.docs||[]
  const checked=await Promise.all(docs.slice(0,20).map(async doc=>{if(!doc.identifier)return null;try{const r=await fetch(`https://archive.org/metadata/${encodeURIComponent(doc.identifier)}`,{cache:'force-cache',next:{revalidate:1800}});if(!r.ok)return null;const metaData:ArchiveMetadata=await r.json(),meta=metaData.metadata||{};if(!hasAllowedRights(meta))return null;const file=playableFile(metaData.files);if(!file?.name)return null;return{id:doc.identifier,title:String(meta.title||doc.title||doc.identifier),year:String(meta.year||doc.year||''),source:'Internet Archive',license:String(meta.licenseurl||meta.license||meta.rights||'Public domain / Creative Commons'),pageUrl:`https://archive.org/details/${encodeURIComponent(doc.identifier)}`,src:fileUrl(doc.identifier,file.name),fileName:file.name,size:Number(file.size||0)}}catch{return null}}))
  const items=checked.filter((v):v is NonNullable<typeof v>=>Boolean(v))
  return NextResponse.json({items,page,query:term,total:Number(data?.response?.numFound||0),source:'Internet Archive',message:items.length?null:'Walang playable na video na may napatunayang public-domain o Creative Commons rights para sa search na ito.'},{headers:{'Cache-Control':'public, s-maxage=900, stale-while-revalidate=3600'}})
 }catch{return NextResponse.json({items:[],message:'Hindi maabot ang libreng video catalog ngayon. Subukan ulit mamaya.'},{status:502,headers:{'Cache-Control':'no-store'}})}
}
