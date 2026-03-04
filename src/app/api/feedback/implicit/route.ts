import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  const supabase = await createServerSupabaseClient()
  const body = await request.json()

  const { error } = await supabase
    .from('feedback_implicit')
    .insert({
      session_id: body.sessionId,
      message_id: body.messageId ?? null,
      signal_type: body.signalType,
      metadata: body.metadata ?? {},
    })

  if (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    )
  }

  return NextResponse.json({ success: true })
}
