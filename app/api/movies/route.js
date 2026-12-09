export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const SUBREDDITS = 'FullMoviesOnYouTube+Shortfilms+fullhorrormovies+FullSciFiMovies'

function extractVideoId(url = '') {
  try {
    const parsed = new URL(url)
    if (parsed.hostname === 'youtu.be' || parsed.hostname.endsWith('.youtu.be')) {
      const id = parsed.pathname.split('/').filter(Boolean)[0]
      return /^[\w-]{11}$/.test(id || '') ? id : null
    }
    if (parsed.hostname.includes('youtube.com')) {
      const id = parsed.searchParams.get('v')
      return /^[\w-]{11}$/.test(id || '') ? id : null
    }
  } catch {
    return null
  }
  return null
}

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const query = (searchParams.get('q') || '').trim() || 'full movie'
  const redditUrl = new URL(
    \`https://www.reddit.com/r/\${SUBREDDITS}/search.json\`
  )
  redditUrl.searchParams.set('q', query)
  redditUrl.searchParams.set('restrict_sr', '1')
  redditUrl.searchParams.set('sort', 'new')
  redditUrl.searchParams.set('limit', '30')

  try {
    const response = await fetch(redditUrl.toString(), {
      headers: {
        'User-Agent': 'web:ysfm-movie-player:v1.0',
        Accept: 'application/json',
      },
      next: { revalidate: 60 },
    })

    if (!response.ok) {
      return Response.json(
        { error: \`Reddit search unavailable (HTTP \${response.status}). Please try again shortly.\` },
        { status: response.status === 429 ? 503 : 502 }
      )
    }

    const payload = await response.json()
    const posts = payload?.data?.children || []
    const seen = new Set()
    const movies = []

    for (const child of posts) {
      const post = child?.data
      if (!post || post.is_self || post.over_18) continue

      const videoId = extractVideoId(post.url || post.permalink)
      if (!videoId || seen.has(videoId)) continue
      seen.add(videoId)

      movies.push({
        id: videoId,
        title: String(post.title || 'Untitled movie').replace(/\s+/g, ' ').trim(),
        thumbnail: \`https://img.youtube.com/vi/\${videoId}/hqdefault.jpg\`,
        category: post.link_flair_text || post.subreddit || 'Movie',
      })
    }

    return Response.json(movies, {
      headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' },
    })
  } catch {
    return Response.json({ error: 'Unable to reach Reddit right now. Please try again.' }, { status: 502 })
  }
}
