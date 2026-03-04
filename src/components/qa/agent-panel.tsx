'use client'

import { useState, useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import {
  Loader2,
  Check,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  FileText,
  AlertCircle,
  Clock,
} from 'lucide-react'
import { AGENT_NAMES, AGENT_DESCRIPTIONS, AGENT_COLORS, AGENT_AVATARS } from '@/lib/constants'
import type { StreamEvent } from '@/lib/agents/types'

const THINKING_STEPS: Record<string, readonly string[]> = {
  forge: ['경험 DB 검색', '유사 사례 매칭', '귀납적 추론 도출'],
  distill: ['규격·표준 참조', '논리 체인 검증', '연역적 결론 도출'],
  alloy: ['위험 요소 스캔', '안전 기준 대조', '리스크 등급 평가'],
  arbiter: ['에이전트 결과 수집', '교차 검증 수행', '합의도 산출'],
  synthesis: ['핵심 인사이트 추출', '출처 교차 확인', '최종 답변 생성'],
}

function ConfidenceRing({ value, size = 36 }: { value: number; size?: number }) {
  const radius = (size - 5) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference - value * circumference
  const color = value >= 0.7 ? '#34d399' : value >= 0.4 ? '#fbbf24' : '#f87171'

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none" stroke="currentColor" strokeWidth="2.5"
          className="text-white/8"
        />
        <circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none" stroke={color} strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-1000"
        />
      </svg>
      <span
        className="absolute inset-0 flex items-center justify-center text-[9px] font-bold"
        style={{ color }}
      >
        {Math.round(value * 100)}
      </span>
    </div>
  )
}

function ThinkingSteps({ agentName, color }: { agentName: string; color: string }) {
  const [activeStep, setActiveStep] = useState(0)
  const steps = THINKING_STEPS[agentName] ?? ['분석 중']

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % steps.length)
    }, 2200)
    return () => clearInterval(interval)
  }, [steps.length])

  return (
    <div className="flex flex-col gap-1">
      {steps.map((step, i) => {
        const isDone = i < activeStep
        const isActive = i === activeStep

        return (
          <div key={step} className="flex items-center gap-2">
            <div className="relative flex size-4 items-center justify-center">
              <div
                className={cn(
                  'size-1.5 rounded-full transition-all duration-500',
                  isDone && 'size-2',
                  isActive && 'size-2',
                  !isDone && !isActive && 'bg-white/10',
                )}
                style={{
                  backgroundColor: isDone ? '#34d399' : isActive ? color : undefined,
                  boxShadow: isActive ? `0 0 8px ${color}88` : undefined,
                }}
              />
              {isActive && (
                <div
                  className="absolute inset-0 rounded-full animate-ping-slow opacity-30"
                  style={{ backgroundColor: color }}
                />
              )}
            </div>
            <span
              className={cn(
                'text-[10px] transition-all duration-300',
                isDone && 'text-emerald-400/60 line-through',
                isActive && 'text-foreground/80 font-medium',
                !isDone && !isActive && 'text-muted-foreground/25',
              )}
            >
              {step}
              {isActive && (
                <span className="ml-1 inline-flex gap-0.5">
                  <span className="animate-dot-pulse size-0.75 rounded-full bg-current" style={{ animationDelay: '0ms' }} />
                  <span className="animate-dot-pulse size-0.75 rounded-full bg-current" style={{ animationDelay: '200ms' }} />
                  <span className="animate-dot-pulse size-0.75 rounded-full bg-current" style={{ animationDelay: '400ms' }} />
                </span>
              )}
            </span>
          </div>
        )
      })}
    </div>
  )
}

function ElapsedTimer() {
  const [elapsed, setElapsed] = useState(0)
  const startRef = useRef(Date.now())

  useEffect(() => {
    const interval = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startRef.current) / 1000))
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  return (
    <span className="flex items-center gap-0.5 text-[9px] text-white/40 tabular-nums">
      <Clock className="size-2.5" />
      {elapsed}s
    </span>
  )
}

interface AgentPanelProps {
  agentName: keyof typeof AGENT_NAMES
  events: StreamEvent[]
}

export function AgentPanel({ agentName, events }: AgentPanelProps) {
  const [expanded, setExpanded] = useState(false)
  const agentEvents = events.filter((e) => e.agent === agentName)
  const latestEvent = agentEvents.at(-1)
  const isThinking = latestEvent?.type === 'thinking'
  const hasResult = agentEvents.some((e) => e.type === 'result')
  const hasError = agentEvents.some((e) => e.type === 'error')
  const isIdle = agentEvents.length === 0

  const color = AGENT_COLORS[agentName]
  const resultEvent = agentEvents.find((e) => e.type === 'result')
  const resultContent = resultEvent?.content ?? ''
  const confidence = resultEvent?.metadata?.confidence as number | undefined
  const sources = resultEvent?.metadata?.sources as Array<{ title: string; type: string }> | undefined
  const riskFactors = resultEvent?.metadata?.risk_factors as string[] | undefined
  const verdict = resultEvent?.metadata?.verdict as string | undefined
  const consensusLevel = resultEvent?.metadata?.consensus_level as number | undefined
  const agentConfidences = resultEvent?.metadata?.agent_confidences as
    Record<'forge' | 'distill' | 'alloy', number> | undefined

  return (
    <div
      className={cn(
        'overflow-hidden rounded-xl border transition-all duration-500',
        isIdle && 'border-white/6 opacity-40',
        isThinking && 'border-white/10',
        hasResult && 'border-white/8',
        hasError && 'border-red-500/20',
      )}
      style={{
        borderColor: isThinking ? `${color}44` : undefined,
        boxShadow: isThinking
          ? `0 0 24px ${color}12, inset 0 1px 0 ${color}18`
          : hasResult
            ? `0 0 12px ${color}08`
            : undefined,
      }}
    >
      {/* Header */}
      <div
        className={cn(
          'flex items-center gap-2.5 px-3 py-2.5 transition-all duration-500',
          (isThinking || hasResult) && 'text-white',
        )}
        style={{
          background: isThinking || hasResult
            ? `linear-gradient(135deg, ${color}cc, ${color}88)`
            : hasError
              ? 'rgba(239, 68, 68, 0.08)'
              : undefined,
        }}
      >
        {/* Avatar with spinning ring */}
        <div className="relative">
          {isThinking && (
            <div
              className="absolute -inset-0.75 rounded-full animate-slow-spin"
              style={{
                background: `conic-gradient(from 0deg, ${color}, transparent 40%, transparent 60%, ${color})`,
              }}
            />
          )}
          <img
            src={AGENT_AVATARS[agentName]}
            alt={AGENT_NAMES[agentName]}
            className={cn(
              'relative size-7 rounded-full object-cover',
              isIdle && 'opacity-40 grayscale',
              isThinking && 'ring-2 ring-background',
            )}
          />
          {hasResult && (
            <div className="absolute -bottom-0.5 -right-0.5 flex size-3.5 items-center justify-center rounded-full bg-emerald-500 ring-2 ring-background">
              <Check className="size-2 text-white" />
            </div>
          )}
          {hasError && (
            <div className="absolute -bottom-0.5 -right-0.5 flex size-3.5 items-center justify-center rounded-full bg-red-500 ring-2 ring-background">
              <AlertTriangle className="size-1.5 text-white" />
            </div>
          )}
        </div>

        {/* Name + description */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className={cn(
              'text-xs font-semibold tracking-tight',
              isIdle && 'text-muted-foreground',
            )}>
              {AGENT_NAMES[agentName]}
            </span>
            {hasResult && confidence !== undefined && (
              <Badge
                variant="secondary"
                className="h-4 px-1.5 text-[9px] bg-white/20 text-white border-0 font-bold"
              >
                {Math.round(confidence * 100)}%
              </Badge>
            )}
          </div>
          <p className={cn(
            'text-[10px] truncate',
            isIdle && 'text-muted-foreground/40',
            (isThinking || hasResult) && 'text-white/50',
            hasError && 'text-red-400/60',
          )}>
            {AGENT_DESCRIPTIONS[agentName]}
          </p>
        </div>

        {/* Status */}
        {isThinking && <ElapsedTimer />}
        {isThinking && <Loader2 className="size-3 animate-spin text-white/60" />}
      </div>

      {/* Content */}
      <div className="overflow-hidden px-3 py-2.5 space-y-2.5">
        {/* Idle */}
        {isIdle && (
          <div className="flex items-center gap-2 py-1">
            <div className="h-px flex-1 bg-white/4" />
            <span className="text-[10px] text-muted-foreground/25 select-none">대기</span>
            <div className="h-px flex-1 bg-white/4" />
          </div>
        )}

        {/* Thinking */}
        {isThinking && (
          <div className="animate-fade-in-up space-y-3">
            <ThinkingSteps agentName={agentName} color={color} />

            {latestEvent?.content && (
              <div
                className="overflow-hidden rounded-lg bg-white/4 px-2.5 py-2 border-l-2"
                style={{ borderColor: `${color}66` }}
              >
                <p className="text-[10px] text-muted-foreground italic leading-relaxed wrap-break-word">
                  {latestEvent.content}
                </p>
              </div>
            )}

            {/* Shimmer skeleton */}
            {!latestEvent?.content && (
              <div className="space-y-1.5">
                <div className="h-2 w-full rounded bg-white/4 animate-shimmer" />
                <div className="h-2 w-3/4 rounded bg-white/4 animate-shimmer" style={{ animationDelay: '200ms' }} />
                <div className="h-2 w-1/2 rounded bg-white/4 animate-shimmer" style={{ animationDelay: '400ms' }} />
              </div>
            )}
          </div>
        )}

        {/* Result */}
        {hasResult && (
          <div className="animate-fade-in-up space-y-2.5">
            {/* Metrics row */}
            {(confidence !== undefined || consensusLevel !== undefined) && (
              <div className="flex items-center gap-3">
                {confidence !== undefined && (
                  <div className="flex items-center gap-2">
                    <ConfidenceRing value={confidence} />
                    <div>
                      <p className="text-[9px] text-muted-foreground/50">신뢰도</p>
                      <p className={cn(
                        'text-[10px] font-semibold',
                        confidence >= 0.7 && 'text-emerald-400',
                        confidence >= 0.4 && confidence < 0.7 && 'text-yellow-400',
                        confidence < 0.4 && 'text-red-400',
                      )}>
                        {confidence >= 0.7 ? '높음' : confidence >= 0.4 ? '보통' : '낮음'}
                      </p>
                    </div>
                  </div>
                )}
                {confidence !== undefined && consensusLevel !== undefined && (
                  <div className="w-px h-6 bg-white/8" />
                )}
                {consensusLevel !== undefined && (
                  <div className="flex items-center gap-2">
                    <ConfidenceRing value={consensusLevel} />
                    <div>
                      <p className="text-[9px] text-muted-foreground/50">합의도</p>
                      <p className="text-[10px] font-semibold text-primary">
                        {consensusLevel >= 0.7 ? '강한 합의' : consensusLevel >= 0.4 ? '부분 합의' : '의견 분산'}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Arbiter verdict — rich card */}
            {agentName === 'arbiter' && verdict && (
              <div className="animate-scale-in space-y-2.5">
                {/* Verdict badge */}
                <div className="flex items-center justify-between">
                  <Badge
                    className={cn(
                      'text-[10px] font-bold px-2.5 py-1 tracking-wide',
                      verdict === 'proceed' && 'bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/20',
                      verdict === 'tentative' && 'bg-yellow-500/15 text-yellow-400 hover:bg-yellow-500/20',
                      verdict === 'analyze_more' && 'bg-orange-500/15 text-orange-400 hover:bg-orange-500/20',
                      verdict === 'stop' && 'bg-red-500/15 text-red-400 hover:bg-red-500/20',
                    )}
                  >
                    {verdict.toUpperCase()}
                  </Badge>
                  {consensusLevel !== undefined && (
                    <span className="text-[9px] text-muted-foreground/50 tabular-nums">
                      합의도 {Math.round(consensusLevel * 100)}%
                    </span>
                  )}
                </div>

                {/* Agent confidence comparison chart */}
                {agentConfidences && (
                  <div className="space-y-1.5 rounded-lg bg-white/3 border border-white/4 px-2.5 py-2 overflow-hidden">
                    <p className="text-[9px] text-muted-foreground/40 uppercase tracking-wider">에이전트 신뢰도 비교</p>
                    {(['forge', 'distill', 'alloy'] as const).map((agent) => {
                      const conf = agentConfidences[agent] ?? 0
                      return (
                        <div key={agent} className="flex items-center gap-1.5">
                          <img
                            src={AGENT_AVATARS[agent]}
                            alt={AGENT_NAMES[agent]}
                            className="size-3.5 rounded-full object-cover shrink-0"
                          />
                          <span className="text-[9px] w-9 text-muted-foreground/60 shrink-0">
                            {AGENT_NAMES[agent]}
                          </span>
                          <div className="flex-1 h-1.5 rounded-full bg-white/6 overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-700"
                              style={{
                                width: `${conf * 100}%`,
                                backgroundColor: AGENT_COLORS[agent],
                              }}
                            />
                          </div>
                          <span className="text-[9px] tabular-nums w-6 text-right text-muted-foreground/50">
                            {Math.round(conf * 100)}%
                          </span>
                        </div>
                      )
                    })}
                  </div>
                )}

                {/* Consensus description */}
                {consensusLevel !== undefined && (
                  <div className="flex items-center gap-2 rounded-lg bg-white/3 border border-white/4 px-2.5 py-2">
                    <ConfidenceRing value={consensusLevel} size={32} />
                    <div className="min-w-0">
                      <p className="text-[10px] font-medium">
                        {consensusLevel >= 0.7 ? '강한 합의' : consensusLevel >= 0.4 ? '부분 합의' : '의견 분산'}
                      </p>
                      <p className="text-[9px] text-muted-foreground/40 truncate">
                        {consensusLevel >= 0.7
                          ? '에이전트 일관된 결론 도달'
                          : consensusLevel >= 0.4
                            ? '일부 관점 차이 존재'
                            : '에이전트 간 상충 분석'}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Alloy risk factors */}
            {agentName === 'alloy' && riskFactors && riskFactors.length > 0 && (
              <div className="space-y-1 overflow-hidden">
                <p className="text-[9px] text-muted-foreground/50 flex items-center gap-1">
                  <AlertCircle className="size-2.5 shrink-0" />
                  위험 요소
                </p>
                <div className="flex flex-col gap-1">
                  {riskFactors.map((rf, i) => (
                    <Badge
                      key={i}
                      variant="outline"
                      className="text-[9px] px-1.5 py-0.5 h-auto border-red-500/20 text-red-400/80 bg-red-500/5 max-w-full truncate block"
                    >
                      {rf}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Result text */}
            {resultContent && (
              <div className="overflow-hidden">
                <p className="text-[11px] leading-relaxed whitespace-pre-wrap wrap-break-word text-foreground/70 overflow-hidden">
                  {expanded ? resultContent : resultContent.slice(0, 120)}
                  {!expanded && resultContent.length > 120 && '...'}
                </p>
                {resultContent.length > 120 && (
                  <button
                    onClick={() => setExpanded((v) => !v)}
                    className="mt-1 flex items-center gap-0.5 text-[10px] text-muted-foreground/40 hover:text-foreground/60 transition-colors"
                  >
                    {expanded ? <ChevronUp className="size-3" /> : <ChevronDown className="size-3" />}
                    {expanded ? '접기' : '더보기'}
                  </button>
                )}
              </div>
            )}

            {/* Sources */}
            {sources && sources.length > 0 && (
              <div className="flex flex-wrap items-center gap-1 pt-0.5 overflow-hidden">
                <FileText className="size-2.5 text-muted-foreground/30 shrink-0" />
                {sources.slice(0, 3).map((src, i) => (
                  <Badge
                    key={i}
                    variant="outline"
                    className="text-[9px] px-1.5 py-0 h-4 border-white/8 text-muted-foreground/50 font-normal max-w-[calc(100%-16px)] truncate"
                  >
                    {src.title}
                  </Badge>
                ))}
                {sources.length > 3 && (
                  <Badge
                    variant="outline"
                    className="text-[9px] px-1.5 py-0 h-4 border-white/8 text-muted-foreground/30 font-normal"
                  >
                    +{sources.length - 3}
                  </Badge>
                )}
              </div>
            )}
          </div>
        )}

        {/* Error */}
        {hasError && (
          <div className="animate-fade-in-up flex items-start gap-2 rounded-lg bg-red-500/5 px-2.5 py-2">
            <AlertTriangle className="size-3 text-red-400 mt-0.5 shrink-0" />
            <p className="text-[11px] text-red-400/80 leading-relaxed">
              {latestEvent?.content}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
