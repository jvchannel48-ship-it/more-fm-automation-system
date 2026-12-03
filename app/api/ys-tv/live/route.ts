import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function GET() {
  return NextResponse.json(
    { message: 'The legacy video-search endpoint is disabled. YS TV now uses the selected IPTV playlist.' },
    { status: 410, headers: { 'Cache-Control': 'no-store' } },
  )
}
