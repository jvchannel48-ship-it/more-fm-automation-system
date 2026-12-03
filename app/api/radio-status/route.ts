import { NextResponse } from 'next/server'
import { getLiveListenerStats, getMediaStorageStats } from '@/lib/storage'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  const memory = process.memoryUsage()
  const uptimeSeconds = Math.max(1, process.uptime())
  const cpu = process.cpuUsage()
  const cpuPercent = Math.min(100, Math.round(((cpu.user + cpu.system) / 1_000_000 / uptimeSeconds) * 1000) / 10)
  const [listenersResult, storageResult] = await Promise.allSettled([getLiveListenerStats(), getMediaStorageStats()])
  const listeners = listenersResult.status === 'fulfilled' ? { ...listenersResult.value, available: true } : { total: 0, byCountry: [], available: false }
  const storage = storageResult.status === 'fulfilled' ? storageResult.value : null

  return NextResponse.json({
    status: 'online',
    station: 'YS FM 107.1',
    frequencyMHz: 107.1,
    broadcast: 'Online livestream',
    server: { status: 'online', cpuPercent },
    memory: { rssBytes: memory.rss, heapUsedBytes: memory.heapUsed, heapTotalBytes: memory.heapTotal },
    storage,
    listeners,
    sampledAt: new Date().toISOString(),
  }, { headers: { 'Cache-Control': 'no-store, max-age=0' } })
}
