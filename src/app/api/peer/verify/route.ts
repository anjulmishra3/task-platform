import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

const MIN_REVIEWS_TO_DECIDE = 2

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { reviewer_session_id, target_session_id, text_matches_audio, audio_is_clear } = body

  if (!reviewer_session_id || !target_session_id) {
    return NextResponse.json({ error: 'reviewer_session_id and target_session_id are required' }, { status: 400 })
  }

  await db.peerVerification.create({
    data: {
      target_session_id,
      reviewer_session_id,
      text_matches_audio,
      audio_is_clear,
    },
  })

  // After each vote, check if the session has enough reviews to be decided
  const reviews = await db.peerVerification.findMany({ where: { target_session_id } })

  if (reviews.length >= MIN_REVIEWS_TO_DECIDE) {
    const approvals = reviews.filter((r) => r.text_matches_audio && r.audio_is_clear).length
    const status = approvals >= reviews.length / 2 ? 'approved' : 'rejected'

    await db.voiceSession.update({
      where: { session_id: target_session_id },
      data: { verification_status: status },
    })

    if (status === 'approved') {
      const session = await db.voiceSession.findUnique({
        where: { session_id: target_session_id },
        select: { string_id: true },
      })
      if (session) {
        await db.stringPool.update({
          where: { string_id: session.string_id },
          data: { current_approved_count: { increment: 1 } },
        })
      }
    }
  }

  return NextResponse.json({ ok: true })
}
