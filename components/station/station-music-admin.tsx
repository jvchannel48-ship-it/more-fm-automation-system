'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

const stations = [
  { id: 'manila', name: 'YS FM 93.5 Manila' },
  { id: 'naga', name: 'YS FM 92.3 Naga' },
  { id: 'cebu', name: 'YS FM 105.5 Cebu' },
  { id: 'davao', name: 'YS FM 96.5 Davao' },
] as const
type Artist = { name: string; genre: string; language: 'english' | 'tagalog' }
type Config = Record<string, Artist[]>
const empty: Config = { manila: [], naga: [], cebu: [], davao: [] }
function parse(value: string): Artist[] {
  return value.split('\n').map(line => line.trim()).filter(Boolean).map(line => {
    const [name, genre, language] = line.split('|').map(v => v.trim())
    return { name, genre: genre || 'Pop', language: language?.toLowerCase() === 'tagalog' ? 'tagalog' as const : 'english' as const }
  })
}
function format(items: Artist[]) { return items.map(a => [a.name, a.genre, a.language].join(' | ')).join('\n') }
export function StationMusicAdmin() {
  const [config, setConfig] = useState<Config>(empty)
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState('')
  const [message, setMessage] = useState('')
  useEffect(() => { fetch('/api/admin/station-music', { cache: 'no-store' }).then(r => { if (!r.ok) throw new Error(); return r.json() }).then((data: Config) => { setConfig(data); setDrafts(Object.fromEntries(stations.map(s => [s.id, format(data[s.id] || [])]))) }).catch(() => setMessage('Mag-login bilang admin para i-edit ang station music.')) }, [])
  const save = async (id: string) => {
    setBusy(id); setMessage('')
    try {
      const response = await fetch('/api/admin/station-music', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ station: id, artists: parse(drafts[id] || '') }) })
      if (!response.ok) throw new Error('Hindi na-save ang station music.')
      const data = await response.json() as Config
      setConfig(data); setDrafts(prev => ({ ...prev, [id]: format(data[id] || []) })); setMessage('Na-save ang station music setup.')
    } catch (error) { setMessage(error instanceof Error ? error.message : 'May error sa pag-save.') }
    finally { setBusy('') }
  }
  return <section className="space-y-3 border-t pt-4">
    <h3 className="font-semibold">Discover All · Independent Station Music Setup</h3>
    <p className="text-xs text-muted-foreground">Isang artist bawat linya: Artist | Genre | english o tagalog. Kapag may sariling list ang station, iyon ang gagamitin nitong song rotation.</p>
    {stations.map(station => <div key={station.id} className="space-y-2 rounded-xl border p-3">
      <Label>{station.name}</Label>
      <Textarea rows={4} value={drafts[station.id] || ''} placeholder={'Mariah Carey | Pop | english\nJose Mari Chan | OPM | tagalog'} onChange={e => setDrafts(prev => ({ ...prev, [station.id]: e.target.value }))} />
      <Button size="sm" disabled={!!busy} onClick={() => void save(station.id)}>{busy === station.id ? 'Saving…' : 'Save station songs'}</Button>
    </div>)}
    {message && <p className="text-xs text-muted-foreground" role="status">{message}</p>}
  </section>
}
