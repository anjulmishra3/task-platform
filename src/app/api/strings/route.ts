import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  const lang = req.nextUrl.searchParams.get('lang') ?? 'hi-IN'

  const string = await db.stringPool.findFirst({
    where: { language_code: lang, string_state: 'ready' },
    orderBy: { current_approved_count: 'asc' }, // prioritize under-represented strings
  })

  if (!string) return NextResponse.json({ error: 'No strings available for this language' }, { status: 404 })

  return NextResponse.json({
    string_id: string.string_id,
    standard_text: string.standard_text,
    colloquial_variant: string.colloquial_variant,
    language_code: string.language_code,
  })
}
