import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { v4 as uuidv4 } from 'uuid'

export async function POST(req: NextRequest) {
  const body = await req.json()
  const {
    session_id,
    mother_tongue,
    native_state,
    native_district,
    age_bracket,
    gender,
  } = body

  if (!session_id) return NextResponse.json({ error: 'session_id is required' }, { status: 400 })

  await db.sessionDemographics.create({
    data: {
      demographic_id: uuidv4(),
      session_id,
      mother_tongue,
      native_state,
      native_district,
      age_bracket,
      user_reported_gender: gender,
    },
  })

  return NextResponse.json({ ok: true })
}
