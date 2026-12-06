import { NextResponse } from 'next/server'
import { isAdmin } from '@/lib/auth'
import { readJson } from '@/lib/storage'

export const dynamic = 'force-dynamic'

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const reports = await readJson<Array<Record<string, unknown>>>('station/stream-reports.json', [])
  return NextResponse.json({ reports: reports.slice(0, 30) }, { headers: { 'Cache-Control': 'no-store' } })
}
