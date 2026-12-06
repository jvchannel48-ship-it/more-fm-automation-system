import { NextResponse } from 'next/server'
import { readJson, writeJson } from '@/lib/storage'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({})) as { station?: unknown; page?: unknown; reportedAt?: unknown; userAgent?: unknown }
    const station = typeof body.station === 'string' ? body.station.slice(0, 120) : 'Unknown station'
    const reports = await readJson<Array<Record<string, unknown>>>('station/stream-reports.json', [])
    const report = {
      id: crypto.randomUUID(),
      station,
      page: typeof body.page === 'string' ? body.page.slice(0, 160) : '/',
      reportedAt: new Date().toISOString(),
      userAgent: typeof body.userAgent === 'string' ? body.userAgent.slice(0, 180) : '',
    }
    await writeJson('station/stream-reports.json', [report, ...reports].slice(0, 100))
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('[morefm] stream report failed', error)
    return NextResponse.json({ error: 'Stream report service unavailable' }, { status: 503 })
  }
}
