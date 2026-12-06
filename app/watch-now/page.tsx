'use client'

import { Tv } from 'lucide-react'
import { IPTVChannels } from '@/components/watch-now/iptv-channels'

export default function WatchNowPage() {
  return (
    <main className="mx-auto min-h-screen max-w-5xl px-3 pb-40 pt-5 text-white sm:px-5">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex size-11 items-center justify-center rounded-2xl bg-red-600">
          <Tv className="size-6" />
        </div>
        <div>
          <h1 className="text-2xl font-black">YS TV</h1>
          <p className="text-xs text-zinc-400">INC Radio (1080p) · Live TV</p>
        </div>
      </div>
      <IPTVChannels />
    </main>
  )
}
