import { generateText } from 'ai'
import { openai } from '@ai-sdk/openai'

import { getAgentConfig, buildUserMessage } from './prompts'
import type {
  AgentName,
  AgentResult,
  AlloyResult,
  ArbiterResult,
  SynthesisResult,
  OntologyContext,
  OrchestrationResult,
  StreamEvent,
} from './types'

function serializeOntologyContext(ctx: OntologyContext): string {
  if (ctx.nodes.length === 0) {
    return '관련 온톨로지 데이터가 없습니다.'
  }

  const sections: string[] = []

  // Group nodes by type for better LLM comprehension
  const byType = new Map<string, typeof ctx.nodes>()
  for (const n of ctx.nodes) {
    if (!byType.has(n.type)) byType.set(n.type, [])
    byType.get(n.type)!.push(n)
  }

  const typeLabels: Record<string, string> = {
    concept: '개념', procedure: '절차', incident: '사고', expert: '전문가', document: '문서',
  }

  for (const [type, nodes] of byType) {
    sections.push(`### ${typeLabels[type] ?? type}`)
    for (const n of nodes) {
      sections.push(`- **${n.title}** [${n.id}]: ${n.description ?? '설명 없음'}`)
    }
    sections.push('')
  }

  if (ctx.edges.length > 0) {
    sections.push('### 관계')
    const nodeMap = new Map(ctx.nodes.map(n => [n.id, n.title]))
    for (const e of ctx.edges) {
      const src = nodeMap.get(e.source) ?? e.source
      const tgt = nodeMap.get(e.target) ?? e.target
      sections.push(`- ${src} --[${e.type}]--> ${tgt}${e.label ? ` (${e.label})` : ''}`)
    }
  } else {
    sections.push('### 관계\n관계 데이터 없음')
  }

  return sections.join('\n')
}

function formatAgentResultsForArbiter(
  forge: AgentResult,
  distill: AgentResult,
  alloy: AlloyResult
): string {
  return [
    '### Forge (귀납적 추론)',
    `신뢰도: ${forge.confidence}`,
    `추론: ${forge.reasoning}`,
    `출처: ${forge.sources.map((s) => s.title).join(', ') || '없음'}`,
    '',
    '### Distill (연역적 추론)',
    `신뢰도: ${distill.confidence}`,
    `추론: ${distill.reasoning}`,
    `출처: ${distill.sources.map((s) => s.title).join(', ') || '없음'}`,
    '',
    '### Alloy (리스크 분석)',
    `신뢰도: ${alloy.confidence}`,
    `추론: ${alloy.reasoning}`,
    `리스크 요인: ${alloy.risk_factors.join('; ') || '없음'}`,
    `출처: ${alloy.sources.map((s) => s.title).join(', ') || '없음'}`,
  ].join('\n')
}

function formatAllResultsForSynthesis(
  forge: AgentResult,
  distill: AgentResult,
  alloy: AlloyResult,
  arbiter: ArbiterResult
): string {
  return [
    formatAgentResultsForArbiter(forge, distill, alloy),
    '',
    '### Arbiter (감사 판정)',
    `판정: ${arbiter.verdict.toUpperCase()}`,
    `합의 수준: ${arbiter.consensus_level}`,
    `추론: ${arbiter.reasoning}`,
  ].join('\n')
}

function parseAgentResponse(raw: string, agentName: AgentName): AgentResult {
  const cleaned = raw
    .replace(/```json\s*/g, '')
    .replace(/```\s*/g, '')
    .trim()

  try {
    const parsed = JSON.parse(cleaned) as Record<string, unknown>
    return {
      agent: agentName,
      reasoning: String(parsed.reasoning ?? ''),
      confidence: Number(parsed.confidence ?? 0),
      sources: Array.isArray(parsed.sources)
        ? parsed.sources.map((s: Record<string, unknown>) => ({
            nodeId: String(s.nodeId ?? ''),
            title: String(s.title ?? ''),
            type: String(s.type ?? 'concept'),
          }))
        : [],
    } as AgentResult
  } catch {
    return {
      agent: agentName,
      reasoning: raw,
      confidence: 0,
      sources: [],
    }
  }
}

function parseAlloyResponse(raw: string): AlloyResult {
  const base = parseAgentResponse(raw, 'alloy')
  const cleaned = raw
    .replace(/```json\s*/g, '')
    .replace(/```\s*/g, '')
    .trim()

  let riskFactors: string[] = []
  try {
    const parsed = JSON.parse(cleaned) as Record<string, unknown>
    if (Array.isArray(parsed.risk_factors)) {
      riskFactors = parsed.risk_factors.map(String)
    }
  } catch {
    // fallback: risk_factors remains empty
  }

  return { ...base, risk_factors: riskFactors }
}

function parseArbiterResponse(raw: string): ArbiterResult {
  const base = parseAgentResponse(raw, 'arbiter')
  const cleaned = raw
    .replace(/```json\s*/g, '')
    .replace(/```\s*/g, '')
    .trim()

  let verdict: ArbiterResult['verdict'] = 'stop'
  let consensusLevel = 0

  try {
    const parsed = JSON.parse(cleaned) as Record<string, unknown>
    const v = String(parsed.verdict ?? 'stop').toLowerCase()
    if (['proceed', 'analyze_more', 'tentative', 'stop'].includes(v)) {
      verdict = v as ArbiterResult['verdict']
    }
    consensusLevel = Number(parsed.consensus_level ?? 0)
  } catch {
    // fallback: defaults applied
  }

  return { ...base, verdict, consensus_level: consensusLevel }
}

function parseSynthesisResponse(raw: string): SynthesisResult {
  const base = parseAgentResponse(raw, 'synthesis')
  const cleaned = raw
    .replace(/```json\s*/g, '')
    .replace(/```\s*/g, '')
    .trim()

  let finalAnswer = ''
  let summary = ''

  try {
    const parsed = JSON.parse(cleaned) as Record<string, unknown>
    finalAnswer = String(parsed.final_answer ?? '')
    summary = String(parsed.summary ?? '')
  } catch {
    finalAnswer = raw
  }

  // Fallback: first sentence of final_answer
  if (!summary && finalAnswer) {
    const firstSentence = finalAnswer.split(/[.。]\s/)[0]
    summary = firstSentence ? `${firstSentence}.` : ''
  }

  return { ...base, summary, final_answer: finalAnswer }
}

async function runAgent(
  agentName: AgentName,
  userMessage: string
): Promise<string> {
  const config = getAgentConfig(agentName)

  const { text } = await generateText({
    model: openai(config.model),
    temperature: config.temperature,
    system: config.systemPrompt,
    prompt: userMessage,
  })

  return text
}

export async function orchestrate(
  question: string,
  ontologyContext: OntologyContext
): Promise<OrchestrationResult> {
  const serializedCtx = serializeOntologyContext(ontologyContext)
  const baseMessage = buildUserMessage(question, serializedCtx)

  // Phase 1: Forge + Distill + Alloy in parallel
  const [forgeSettled, distillSettled, alloySettled] = await Promise.allSettled([
    runAgent('forge', baseMessage),
    runAgent('distill', baseMessage),
    runAgent('alloy', baseMessage),
  ])

  const forgeResult = parseAgentResponse(
    forgeSettled.status === 'fulfilled' ? forgeSettled.value : '',
    'forge'
  )
  const distillResult = parseAgentResponse(
    distillSettled.status === 'fulfilled' ? distillSettled.value : '',
    'distill'
  )
  const alloyResult = parseAlloyResponse(
    alloySettled.status === 'fulfilled' ? alloySettled.value : ''
  )

  // Phase 2: Arbiter evaluates
  const arbiterMessage = buildUserMessage(
    question,
    serializedCtx,
    formatAgentResultsForArbiter(forgeResult, distillResult, alloyResult)
  )
  const arbiterRaw = await runAgent('arbiter', arbiterMessage)
  const arbiterResult = parseArbiterResponse(arbiterRaw)

  // Phase 3: Synthesis generates final answer
  const synthesisMessage = buildUserMessage(
    question,
    serializedCtx,
    formatAllResultsForSynthesis(forgeResult, distillResult, alloyResult, arbiterResult)
  )
  const synthesisRaw = await runAgent('synthesis', synthesisMessage)
  const synthesisResult = parseSynthesisResponse(synthesisRaw)

  return {
    forge: forgeResult,
    distill: distillResult,
    alloy: alloyResult,
    arbiter: arbiterResult,
    synthesis: synthesisResult,
  }
}

export async function orchestrateWithStream(
  question: string,
  ontologyContext: OntologyContext,
  emit: (event: StreamEvent) => void,
  preSerializedContext?: string
): Promise<OrchestrationResult> {
  const serializedCtx = preSerializedContext ?? serializeOntologyContext(ontologyContext)
  const baseMessage = buildUserMessage(question, serializedCtx)

  // Phase 1: parallel agents
  emit({ agent: 'forge', type: 'thinking', content: '현장 경험 기반으로 유사 사례를 분석하고 있습니다...' })
  emit({ agent: 'distill', type: 'thinking', content: '설계 규격 및 표준 문서를 검토하고 있습니다...' })
  emit({ agent: 'alloy', type: 'thinking', content: '리스크 및 안전 요소를 분석하고 있습니다...' })

  const [forgeSettled, distillSettled, alloySettled] = await Promise.allSettled([
    runAgent('forge', baseMessage),
    runAgent('distill', baseMessage),
    runAgent('alloy', baseMessage),
  ])

  const forgeResult = parseAgentResponse(
    forgeSettled.status === 'fulfilled' ? forgeSettled.value : '',
    'forge'
  )
  if (forgeSettled.status === 'rejected') {
    emit({ agent: 'forge', type: 'error', content: '분석 중 오류가 발생했습니다.' })
  } else {
    emit({
      agent: 'forge',
      type: 'result',
      content: forgeResult.reasoning,
      metadata: { confidence: forgeResult.confidence },
    })
  }

  const distillResult = parseAgentResponse(
    distillSettled.status === 'fulfilled' ? distillSettled.value : '',
    'distill'
  )
  if (distillSettled.status === 'rejected') {
    emit({ agent: 'distill', type: 'error', content: '분석 중 오류가 발생했습니다.' })
  } else {
    emit({
      agent: 'distill',
      type: 'result',
      content: distillResult.reasoning,
      metadata: { confidence: distillResult.confidence },
    })
  }

  const alloyResult = parseAlloyResponse(
    alloySettled.status === 'fulfilled' ? alloySettled.value : ''
  )
  if (alloySettled.status === 'rejected') {
    emit({ agent: 'alloy', type: 'error', content: '분석 중 오류가 발생했습니다.' })
  } else {
    emit({
      agent: 'alloy',
      type: 'result',
      content: alloyResult.reasoning,
      metadata: {
        confidence: alloyResult.confidence,
        risk_factors: alloyResult.risk_factors,
      },
    })
  }

  // Phase 2: Arbiter
  emit({ agent: 'arbiter', type: 'thinking', content: '에이전트 분석 결과를 종합 평가하고 있습니다...' })

  const arbiterMessage = buildUserMessage(
    question,
    serializedCtx,
    formatAgentResultsForArbiter(forgeResult, distillResult, alloyResult)
  )
  const arbiterRaw = await runAgent('arbiter', arbiterMessage)
  const arbiterResult = parseArbiterResponse(arbiterRaw)

  emit({
    agent: 'arbiter',
    type: 'result',
    content: arbiterResult.reasoning,
    metadata: {
      verdict: arbiterResult.verdict,
      consensus_level: arbiterResult.consensus_level,
      agent_confidences: {
        forge: forgeResult.confidence,
        distill: distillResult.confidence,
        alloy: alloyResult.confidence,
      },
    },
  })

  // Phase 3: Synthesis
  emit({ agent: 'synthesis', type: 'thinking', content: '최종 답변을 생성하고 있습니다...' })

  const synthesisMessage = buildUserMessage(
    question,
    serializedCtx,
    formatAllResultsForSynthesis(forgeResult, distillResult, alloyResult, arbiterResult)
  )
  const synthesisRaw = await runAgent('synthesis', synthesisMessage)
  const synthesisResult = parseSynthesisResponse(synthesisRaw)

  emit({
    agent: 'synthesis',
    type: 'result',
    content: synthesisResult.final_answer,
    metadata: {
      confidence: synthesisResult.confidence,
      summary: synthesisResult.summary,
    },
  })

  return {
    forge: forgeResult,
    distill: distillResult,
    alloy: alloyResult,
    arbiter: arbiterResult,
    synthesis: synthesisResult,
  }
}
