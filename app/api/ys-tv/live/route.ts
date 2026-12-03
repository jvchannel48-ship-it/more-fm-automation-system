import {NextResponse} from 'next/server'

export const dynamic = 'force-dynamic'
export const revalidate = 0

type ArchiveDoc = {identifier?:string;title?:string;year?:string}
type ArchiveFile = {name?:string;format?:string;size?:string;source?:string}
type ArchiveMetadata = {metadata?:Record<string,any>;files?:ArchiveFile[]}

const ALLOWED_LICENSES = [
  'creativecommons.org/publicdomain/mark/1.0',
  'creativecommons.org/publicdomain/zero/1.0',
  'creativecommons.org/licenses/by/',
  'creativecommons.org/licenses/by-sa/',
]
function hasAllowedRights(meta:Record<string,any>={}) {
  const license = String(meta.licenseurl || meta.license || '').toLowerCase()
  const rights = String(meta.rights || '').toLowerCase()
  return ALLOWED_LICENSES.some(value => license.includes(value)) ||
    rights.includes('public domain') ||
    rights.includes('creative commons attribution') ||
    rights.includes('creative commons attribution-sharealike')
}
function playableFile(files:ArchiveFile[] = []) {
  const candidates = files.filter(file => {
    const name = String(file.name || '').toLowerCase()
    const format = String(file.format || '').toLowerCase()
    return name.endsWith('.mp4') && !name.includes('_thumb') &&
      !name.includes('sample') && !name.includes('preview') &&
      (format.includes('mpeg4') || format.includes('h.264') || format.includes('unknown') || !format)
  })
  candidates.sort((a,b) => Number(b.size || 0) - Number(a.size || 0))
  return candidates[0]
}
function fileUrl(identifier:string,name:string) {
  const safeName = name.split('/').map(part => encodeURIComponent(part)).join('/')
  return `https://archive.org/download/${encodeURIComponent(identifier)}/${safeName}`
}

export async function GET() {
  try {
    const query = 'mediatype:movies AND (collection:feature_films OR collection:classic_tv OR collection:opensource_movies)'
    const searchUrl = new URL('https://archive.org/advancedsearch.php')
    searchUrl.searchParams.set('q', query)
    searchUrl.searchParams.append('fl[]', 'identifier')
    searchUrl.searchParams.append('fl[]', 'title')
    searchUrl.searchParams.append('fl[]', 'year')
    searchUrl.searchParams.set('rows', '36')
    searchUrl.searchParams.set('page', '1')
    searchUrl.searchParams.set('output', 'json')
    searchUrl.searchParams.set('sort[]', 'downloads desc')
    const searchResponse = await fetch(searchUrl, {next:{revalidate:3600},headers:{'User-Agent':'YS-FM-107.1-TV/1.0 (public-domain media discovery)'}})
    if (!searchResponse.ok) throw new Error('Archive search unavailable')
    const searchData = await searchResponse.json()
    const docs:ArchiveDoc[] = searchData?.response?.docs || []
    const checked = await Promise.all(docs.slice(0,24).map(async doc => {
      if (!doc.identifier) return null
      try {
        const response = await fetch(`https://archive.org/metadata/${encodeURIComponent(doc.identifier)}`, {next:{revalidate:3600}})
        if (!response.ok) return null
        const data:ArchiveMetadata = await response.json()
        const meta = data.metadata || {}
        if (!hasAllowedRights(meta)) return null
        const file = playableFile(data.files)
        if (!file?.name) return null
        return {
          id:doc.identifier,
          title:String(meta.title || doc.title || doc.identifier),
          year:String(meta.year || doc.year || ''),
          source:'Internet Archive',
          license:String(meta.licenseurl || meta.license || meta.rights || 'Public domain / Creative Commons'),
          pageUrl:`https://archive.org/details/${encodeURIComponent(doc.identifier)}`,
          src:fileUrl(doc.identifier,file.name),
        }
      } catch { return null }
    }))
    const items = checked.filter((item):item is NonNullable<typeof item> => Boolean(item))
    return NextResponse.json({items,source:'Internet Archive',updatedAt:new Date().toISOString(),message:items.length ? null : 'Walang nahanap na playable na pelikula o episode na may kinikilalang public-domain o Creative Commons rights sa kasalukuyang search.'},{headers:{'Cache-Control':'public, s-maxage=3600, stale-while-revalidate=86400'}})
  } catch {
    return NextResponse.json({items:[],source:'Internet Archive',message:'Hindi maabot ang libreng movie catalog ngayon. Susubukan ulit mamaya.'},{status:502,headers:{'Cache-Control':'no-store'}})
  }
}
