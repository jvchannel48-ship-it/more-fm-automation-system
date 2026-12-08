import { NextRequest, NextResponse } from 'next/server'
import { ysFmTimeCheckPrompt } from '@/lib/schedule'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 30

export async function GET(request: NextRequest) {
  const rawAt = request.nextUrl.searchParams.get('at')
  const parsedAt = rawAt ? Number(rawAt) : Date.now()
  const at = Number.isFinite(parsedAt) && parsedAt > 0 ? parsedAt : Date.now()
  let tts: InstanceType<(typeof import('msedge-tts'))['MsEdgeTTS']> | undefined

  try {
    const { MsEdgeTTS, OUTPUT_FORMAT } = await import('msedge-tts')
    tts = new MsEdgeTTS({ connectionTimeoutMs: 12000, synthesisTimeoutMs: 20000 })
    await tts.setMetadata('en-US-ChristopherNeural', OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3)
    const { audioStream } = tts.toStream(ysFmTimeCheckPrompt(at))
    const chunks: Buffer[] = []
    for await (const chunk of audioStream) chunks.push(Buffer.from(chunk))
    const audio = Buffer.concat(chunks)
    if (!audio.length) throw new Error('Edge TTS returned an empty audio response')
    return new NextResponse(new Uint8Array(audio), {
      headers: {
        'Content-Type': 'audio/mpeg',
        'Content-Length': String(audio.length),
        'Cache-Control': 'public, max-age=86400, s-maxage=86400, immutable',
        'Content-Disposition': 'inline; filename="ysfm-time-check.mp3"',
      },
    })
  } catch (error) {
    console.error('[morefm] Christopher Edge TTS time check failed', error)
    return NextResponse.json({ error: 'YS FM time check voice is temporarily unavailable' }, { status: 502 })
  } finally {
    tts?.close()
  }
}
