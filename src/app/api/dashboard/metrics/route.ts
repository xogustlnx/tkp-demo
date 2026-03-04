import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'

interface NodeRow { id: string; verified: boolean }
interface FeedbackRow { feedback_type: string }
interface ImplicitRow { signal_type: string }
interface MetricRow {
  metric_date: string
  knowledge_coverage: number | null
  expert_validation_rate: number | null
  hallucination_rate: number | null
  feedback_conversion_rate: number | null
  total_questions: number
  total_positive_feedback: number
  total_negative_feedback: number
  total_nodes: number
  total_verified_nodes: number
}

export async function GET(request: NextRequest) {
  const supabase = await createServerSupabaseClient()
  const searchParams = request.nextUrl.searchParams
  const from = searchParams.get('from')
  const to = searchParams.get('to')

  // 최근 품질 지표 히스토리
  let metricsQuery = supabase
    .from('quality_metrics_daily')
    .select('*')
    .order('metric_date', { ascending: true })

  if (from) metricsQuery = metricsQuery.gte('metric_date', from)
  if (to) metricsQuery = metricsQuery.lte('metric_date', to)

  const [metricsResult, nodesResult, feedbackResult, implicitResult] = await Promise.all([
    metricsQuery,
    supabase.from('ontology_nodes').select('id, verified'),
    supabase.from('feedback_explicit').select('feedback_type'),
    supabase.from('feedback_implicit').select('signal_type'),
  ])

  if (metricsResult.error) {
    return NextResponse.json(
      { success: false, error: metricsResult.error.message },
      { status: 500 }
    )
  }

  const nodes = (nodesResult.data ?? []) as unknown as NodeRow[]
  const totalNodes = nodes.length
  const verifiedNodes = nodes.filter((n) => n.verified).length

  const feedbackData = (feedbackResult.data ?? []) as unknown as FeedbackRow[]
  const thumbsUp = feedbackData.filter((f) => f.feedback_type === 'thumbs_up').length
  const thumbsDown = feedbackData.filter((f) => f.feedback_type === 'thumbs_down').length
  const expertEdits = feedbackData.filter((f) => f.feedback_type === 'expert_edit').length
  const corrections = feedbackData.filter((f) => f.feedback_type === 'correction').length

  const implicitData = (implicitResult.data ?? []) as unknown as ImplicitRow[]
  const implicitBreakdown = {
    reQuestion: implicitData.filter((s) => s.signal_type === 're_question').length,
    copyThenLeave: implicitData.filter((s) => s.signal_type === 'copy_then_leave').length,
    sameQuestionRepeat: implicitData.filter((s) => s.signal_type === 'same_question_repeat').length,
    rebuttalQuestion: implicitData.filter((s) => s.signal_type === 'rebuttal_question').length,
  }

  const metrics = (metricsResult.data ?? []) as unknown as MetricRow[]
  const latest = metrics.at(-1)

  return NextResponse.json({
    success: true,
    data: {
      current: {
        knowledgeCoverage: latest?.knowledge_coverage ?? (totalNodes > 0 ? 0.3 : 0),
        expertValidationRate: totalNodes > 0 ? verifiedNodes / totalNodes : 0,
        hallucinationRate: latest?.hallucination_rate ?? 0.02,
        feedbackConversionRate: latest?.feedback_conversion_rate ?? 0.4,
      },
      history: metrics,
      feedbackBreakdown: {
        thumbsUp,
        thumbsDown,
        expertEdits,
        corrections,
      },
      implicitSignals: implicitBreakdown,
      ontologyStats: {
        totalNodes,
        verifiedNodes,
      },
    },
  })
}
