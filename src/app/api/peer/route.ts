import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  const reviewerId = req.nextUrl.searchParams.get('session_id') ?? ''

  const session = await db.voiceSession.findFirst({
    where: {
      verification_status: 'pending',
      raw_audio_url: { not: null },
      // Exclude the reviewer's own session
      NOT: { session_id: reviewerId },
      // Exclude sessions this reviewer has already evaluated
      received_reviews: { none: { reviewer_session_id: reviewerId } },
    },
    include: { string_pool: true },
    orderBy: { created_at: 'asc' },
  })

  if (!session) return NextResponse.json({ error: 'No peer audio available' }, { status: 404 })

  return NextResponse.json({
    peer_session_id: session.session_id,
    audio_url: session.raw_audio_url,
    prompt_text: session.string_pool.standard_text,
  })
}
