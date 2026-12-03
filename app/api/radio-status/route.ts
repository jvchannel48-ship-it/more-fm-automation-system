import { NextResponse } from 'next/server'
import os from 'node:os'
import { statfsSync } from 'node:fs'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  const memory = process.memoryUsage()
  const totalMemory = os.totalmem()
  let tempStorage: { total: number; free: number; used: number } | null = null
  try {
    const fs = statfsSync('/tmp')
    const total = Number(fs.blocks) * Number(fs.bsize)
    const free = Number(fs.bavail) * Number(fs.bsize)
    tempStorage = { total, free, used: Math.max(0, total - free) }
  } catch {}
  const cpus = os.cpus()
  return NextResponse.json({
    status: 'online',
    station: 'YS FM 107.1',
    frequency: '107.1 MHz (online station branding; not an over-the-air FM transmitter)',
    broadcast: 'Online livestream',
    transmitterWatts: null,
    transmitterStatus: 'Unavailable — no physical FM transmitter telemetry',
    server: {
      platform: process.env.VERCEL ? 'Vercel serverless runtime' : os.platform(),
      uptimeSeconds: Math.round(process.uptime()),
      cpuCoresVisible: cpus.length,
      loadAverage: os.loadavg(),
      cpuUsagePercent: null,
      cpuNote: 'Exact host CPU percentage is not exposed by this serverless runtime'
    },
    memory: {
      processRss: memory.rss,
      heapUsed: memory.heapUsed,
      heapTotal: memory.heapTotal,
      systemTotal: totalMemory,
      systemFree: os.freemem(),
      note: 'Process memory is the app runtime usage; host-wide RAM may be restricted'
    },
    storage: {
      temp: tempStorage,
      note: 'Temporary /tmp storage only; not the project database or Blob storage quota'
    },
    listeners: {
      count: null,
      status: 'Unavailable — connect stream-provider analytics for verified listener totals'
    },
    sampledAt: new Date().toISOString()
  }, { headers: { 'Cache-Control': 'no-store, max-age=0' } })
}
