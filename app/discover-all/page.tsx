'use client'

import { useState } from 'react'
import useSWR from 'swr'
import { Play, Pause } from 'lucide-react'
import { useBroadcast } from '@/hooks/use-broadcast'
import type { NowResponse } from '@/lib/types'

const stations = [
  { id: 'manila', name: 'YS FM 93.5 Manila' },
  { id: 'naga', name: 'YS FM 92.3 Naga' },
  { id: 'cebu', name: 'YS FM 105.5 Cebu' },
  { id: 'davao', name: 'YS FM 96.5 Davao' },
] as const
const fetcher = async (url: string) => {
  const response = await fetch(url, { cache: 'no-store' })
  if (!response.ok) throw new Error('Station unavailable')
  return response.json() as Promise<NowResponse>
}

export default function DiscoverAllStationsPage() {
  const [selected, setSelected] = useState<string | null>(null)
  const [playing, setPlaying] = useState(false)
  const manila = useSWR('/api/stations/manila/now', fetcher, { refreshInterval: 12000, revalidateOnFocus: true })
  const naga = useSWR('/api/stations/naga/now', fetcher, { refreshInterval: 12000, revalidateOnFocus: true })
  const cebu = useSWR('/api/stations/cebu/now', fetcher, { refreshInterval: 12000, revalidateOnFocus: true })
  const davao = useSWR('/api/stations/davao/now', fetcher, { refreshInterval: 12000, revalidateOnFocus: true })
  const dataById: Record<string, NowResponse | undefined> = { manila: manila.data, naga: naga.data, cebu: cebu.data, davao: davao.data }
  const activeData = selected ? dataById[selected] : undefined
  const { buffering, unlock } = useBroadcast(activeData, playing, 0.7)

  const toggle = (id: string) => {
    unlock()
    if (selected === id && playing) { setPlaying(false); return }
    setSelected(id)
    setPlaying(true)
  }

  return <main className="mx-auto min-h-[45vh] max-w-3xl px-4 pb-40 pt-6">
    <h1 className="mb-6 text-2xl font-black tracking-tight">Discover All YS FM Station</h1>
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {stations.map(station => {
        const active = selected === station.id && playing
        const data = dataById[station.id]
        const unavailable = !!data?.offAir
        return <div key={station.id} className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-zinc-900/90 p-4 shadow-lg">
          <h2 className="min-w-0 flex-1 truncate text-base font-bold">{station.name}</h2>
          <button type="button" onClick={() => toggle(station.id)} disabled={unavailable} aria-label={active ? 'Pause station' : 'Play station'} className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground disabled:opacity-40">
            {active ? <Pause className="size-6" /> : <Play className="ml-0.5 size-6" />}
          </button>
        </div>
      })}
    </div>
    {selected && playing && buffering && <span className="sr-only">Loading station audio</span>}
  </main>
}
