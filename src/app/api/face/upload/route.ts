import { NextRequest, NextResponse } from 'next/server'
import { v4 as uuidv4 } from 'uuid'
import { uploadToEphemeralBucket } from '@/lib/storage'

export async function POST(req: NextRequest) {
  const form = await req.formData()
  const file = form.get('face_image') as File | null
  if (!file) return NextResponse.json({ error: 'face_image is required' }, { status: 400 })

  const sessionId = uuidv4()
  const buffer = Buffer.from(await file.arrayBuffer())

  // Stored in the ephemeral bucket only; a lifecycle rule auto-deletes after 24 h.
  // Never written to the same bucket or DB table as audio data.
  await uploadToEphemeralBucket(`faces/${sessionId}.jpg`, buffer, 'image/jpeg')

  return NextResponse.json({ session_id: sessionId })
}
