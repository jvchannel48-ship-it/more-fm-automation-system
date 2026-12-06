import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function GET() {
  const version = process.env.VERCEL_GIT_COMMIT_SHA || process.env.NEXT_PUBLIC_APP_VERSION || 'ysfm-web-current'
  return NextResponse.json({ version: version.slice(0, 12), updatedAt: new Date().toISOString() }, {
    headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' },
  })
}
