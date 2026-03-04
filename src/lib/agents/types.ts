import type { NodeType } from '@/lib/supabase/types'

export const AGENT_NAMES = {
  FORGE: 'forge',
  DISTILL: 'distill',
  ALLOY: 'alloy',
  ARBITER: 'arbiter',
  SYNTHESIS: 'synthesis',
} as const

export type AgentName = (typeof AGENT_NAMES)[keyof typeof AGENT_NAMES]

export const ARBITER_VERDICTS = {
  PROCEED: 'proceed',
  ANALYZE_MORE: 'analyze_more',
  TENTATIVE: 'tentative',
  STOP: 'stop',
} as const

export type ArbiterVerdict =
  (typeof ARBITER_VERDICTS)[keyof typeof ARBITER_VERDICTS]

export interface AgentConfig {
  name: AgentName
  model: string
  temperature: number
  systemPrompt: string
}

export interface AgentResult {
  agent: AgentName
  reasoning: string
  confidence: number
  sources: Array<{ nodeId: string; title: string; type: NodeType }>
}

export interface AlloyResult extends AgentResult {
  risk_factors: string[]
}

export interface ArbiterResult extends AgentResult {
  verdict: ArbiterVerdict
  consensus_level: number
}

export interface SynthesisResult extends AgentResult {
  summary: string
  final_answer: string
}

export const STREAM_EVENT_TYPES = {
  THINKING: 'thinking',
  RESULT: 'result',
  ERROR: 'error',
} as const

export type StreamEventType =
  (typeof STREAM_EVENT_TYPES)[keyof typeof STREAM_EVENT_TYPES]

export interface StreamEvent {
  agent: AgentName
  type: StreamEventType
  content: string
  metadata?: Record<string, unknown>
}

export interface OntologyContext {
  nodes: Array<{
    id: string
    type: NodeType
    title: string
    description: string | null
  }>
  edges: Array<{
    source: string
    target: string
    type: string
    label: string | null
  }>
}

export interface QARequest {
  sessionId?: string
  question: string
  context?: {
    domainFilter?: string[]
    expertLevel?: 'beginner' | 'intermediate' | 'expert'
  }
}

export interface OrchestrationResult {
  forge: AgentResult
  distill: AgentResult
  alloy: AlloyResult
  arbiter: ArbiterResult
  synthesis: SynthesisResult
}
