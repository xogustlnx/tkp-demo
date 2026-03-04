import { NextRequest, NextResponse } from 'next/server'

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { orchestrateWithStream } from '@/lib/agents/orchestrator'
import { analyzeQuestion, retrieveContext, serializeSubgraph, toOntologyContext } from '@/lib/ontology/graph-rag'
import type { StreamEvent } from '@/lib/agents/types'
import type { AgentTraces } from '@/lib/supabase/types'

export const maxDuration = 120

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as Record<string, unknown>
    const question = String(body.question ?? '')
    const sessionId = body.sessionId as string | undefined

    if (!question.trim()) {
      return NextResponse.json(
        { success: false, error: '질문을 입력해주세요.' },
        { status: 400 }
      )
    }

    const supabase = await createServerSupabaseClient()

    // Graph-RAG: 질문 분석 → 하이브리드 검색 → 그래프 확장 → 경로 기반 직렬화
    const analysis = await analyzeQuestion(question)
    const subgraphContext = await retrieveContext(question, analysis)
    const ontologyContext = toOntologyContext(subgraphContext)
    const serializedContext = serializeSubgraph(subgraphContext)

    // Create or reuse session
    let activeSessionId = sessionId
    if (!activeSessionId) {
      const { data: session, error: sessionError } = await supabase
        .from('qa_sessions')
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .insert({ title: question.slice(0, 100) } as any)
        .select('id')
        .single()

      const sessionData = session as unknown as { id: string } | null
      if (sessionError || !sessionData) {
        return NextResponse.json(
          { success: false, error: '세션 생성에 실패했습니다.' },
          { status: 500 }
        )
      }
      activeSessionId = sessionData.id
    }

    // Save user message
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await supabase.from('qa_messages').insert({
      session_id: activeSessionId,
      role: 'user',
      content: question,
    } as any)

    const encoder = new TextEncoder()
    const stream = new ReadableStream({
      async start(controller) {
        const sendEvent = (event: StreamEvent) => {
          const data = JSON.stringify(event)
          controller.enqueue(encoder.encode(`data: ${data}\n\n`))
        }

        try {
          // Send session info + retrieval metadata
          sendEvent({
            agent: 'synthesis',
            type: 'thinking',
            content: '',
            metadata: {
              sessionId: activeSessionId,
              retrievedNodes: subgraphContext.nodes.length,
              retrievedEdges: subgraphContext.edges.length,
              discoveredPaths: subgraphContext.paths.length,
              questionIntent: analysis.intent,
            },
          })

          const result = await orchestrateWithStream(
            question,
            ontologyContext,
            sendEvent,
            serializedContext
          )

          // Save assistant message with agent traces
          const agentTraces: AgentTraces = {
            forge: {
              reasoning: result.forge.reasoning,
              confidence: result.forge.confidence,
              sources: result.forge.sources.map((s) => ({
                nodeId: s.nodeId,
                title: s.title,
                type: s.type,
              })),
            },
            distill: {
              reasoning: result.distill.reasoning,
              confidence: result.distill.confidence,
              sources: result.distill.sources.map((s) => ({
                nodeId: s.nodeId,
                title: s.title,
                type: s.type,
              })),
            },
            alloy: {
              reasoning: result.alloy.reasoning,
              confidence: result.alloy.confidence,
              sources: result.alloy.sources.map((s) => ({
                nodeId: s.nodeId,
                title: s.title,
                type: s.type,
              })),
              risk_factors: result.alloy.risk_factors,
            },
            arbiter: {
              verdict: result.arbiter.verdict,
              explanation: result.arbiter.reasoning,
              consensus_level: result.arbiter.consensus_level,
            },
            synthesis: {
              reasoning: result.synthesis.reasoning,
              confidence: result.synthesis.confidence,
              sources: result.synthesis.sources.map((s) => ({
                nodeId: s.nodeId,
                title: s.title,
                type: s.type,
              })),
              summary: result.synthesis.summary,
              final_answer: result.synthesis.final_answer,
            },
          }

          const referencedNodes = [
            ...result.forge.sources,
            ...result.distill.sources,
            ...result.alloy.sources,
            ...result.synthesis.sources,
          ].map((s) => s.nodeId)

          const uniqueNodeIds = [...new Set(referencedNodes)]

          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          await supabase.from('qa_messages').insert({
            session_id: activeSessionId,
            role: 'assistant',
            content: result.synthesis.final_answer,
            agent_traces: agentTraces,
            referenced_nodes: uniqueNodeIds,
          } as any)

          // Send done event
          controller.enqueue(encoder.encode('data: [DONE]\n\n'))
        } catch (error) {
          const message =
            error instanceof Error ? error.message : '알 수 없는 오류'
          console.error('[QA Stream Error]', message)

          sendEvent({
            agent: 'synthesis',
            type: 'error',
            content: `오류가 발생했습니다: ${message}`,
          })
        } finally {
          controller.close()
        }
      },
    })

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : '알 수 없는 오류'
    console.error('[QA Stream Error]', message)
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    )
  }
}
