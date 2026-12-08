import { NextResponse } from 'next/server'
import { getSettings } from '@/lib/storage'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function GET() {
  const settings = await getSettings()
  return NextResponse.json({
    version: settings.midiokeVersion ?? '3.3.9',
    apkUrl: settings.midiokeApkUrl ?? 'https://midioke-official.vercel.app/download/latest',
    websiteUrl: settings.midiokeWebsiteUrl ?? 'https://midioke-official.vercel.app',
    remoteUrl: settings.midiokeRemoteUrl ?? 'https://midioke-app.vercel.app/remote',
  }, { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } })
}
