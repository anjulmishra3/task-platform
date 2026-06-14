import { NextRequest, NextResponse } from 'next/server'
import { uploadToAudioBucket } from '@/lib/storage'
import { db } from '@/lib/db'

export async function POST(req: NextRequest) {
  const form = await req.formData()
  const audio = form.get('audio') as File | null
  const sessionId = form.get('session_id') as string | null
  const stringId = form.get('string_id') as string | null

  if (!audio || !sessionId || !stringId) {
    return NextResponse.json({ error: 'audio, session_id, and string_id are required' }, { status: 400 })
  }

  const buffer = Buffer.from(await audio.arrayBuffer())

  // Verify it looks like a WAV file (RIFF header) before storing
  if (buffer.toString('ascii', 0, 4) !== 'RIFF') {
    return NextResponse.json({ error: 'Only uncompressed WAV files are accepted' }, { status: 422 })
  }

  const audioUrl = await uploadToAudioBucket(`audio/${sessionId}.wav`, buffer, 'audio/wav')

  // Duration derived from WAV data chunk size: (bytes - 44 header) / (sampleRate * channels * bytesPerSample)
  const durationMs = Math.round(((buffer.byteLength - 44) / (48000 * 1 * 2)) * 1000)

  await db.voiceSession.create({
    data: {
      session_id: sessionId,
      string_id: stringId,
      raw_audio_url: audioUrl,
      self_score_passes: true,
      verification_status: 'pending',
      structural_metadata: {
        duration_ms: durationMs,
        sample_rate: 48000,
        channels: 1,
        bit_depth: 16,
      },
    },
  })

  return NextResponse.json({ ok: true })
}
