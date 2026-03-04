import { NextRequest, NextResponse } from 'next/server'

import { createServerSupabaseClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  try {
    const supabase = await createServerSupabaseClient()
    const { searchParams } = new URL(request.url)
    const sessionId = searchParams.get('sessionId')

    if (sessionId) {
      // Fetch specific session with messages
      const [sessionRes, messagesRes] = await Promise.all([
        supabase
          .from('qa_sessions')
          .select('*')
          .eq('id', sessionId)
          .single(),
        supabase
          .from('qa_messages')
          .select('*')
          .eq('session_id', sessionId)
          .order('created_at', { ascending: true }),
      ])

      if (sessionRes.error) {
        return NextResponse.json(
          { success: false, error: '세션을 찾을 수 없습니다.' },
          { status: 404 }
        )
      }

      return NextResponse.json({
        success: true,
        data: {
          session: sessionRes.data,
          messages: messagesRes.data ?? [],
        },
      })
    }

    // Fetch all sessions (most recent first)
    const { data: sessions, error } = await supabase
      .from('qa_sessions')
      .select('*')
      .order('updated_at', { ascending: false })
      .limit(50)

    if (error) {
      return NextResponse.json(
        { success: false, error: '세션 목록 조회에 실패했습니다.' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      data: { sessions: sessions ?? [] },
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : '알 수 없는 오류'
    console.error('[QA API Error]', message)
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    )
  }
}
