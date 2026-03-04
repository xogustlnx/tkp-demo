'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import {
  Sparkles,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  ShieldCheck,
  BookOpen,
  Lightbulb,
} from 'lucide-react'
import Link from 'next/link'

interface SynthesisResultProps {
  content: string
  metadata?: Record<string, unknown>
}

function ConfidenceRing({ value, size = 40 }: { value: number; size?: number }) {
  const radius = (size - 6) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference - value * circumference
  const color = value >= 0.7 ? '#34d399' : value >= 0.4 ? '#fbbf24' : '#f87171'

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none" stroke="currentColor" strokeWidth="3"
          className="text-white/10"
        />
        <circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none" stroke={color} strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-700"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold" style={{ color }}>
        {Math.round(value * 100)}
      </span>
    </div>
  )
}

export function SynthesisResult({ content, metadata }: SynthesisResultProps) {
  const [copied, setCopied] = useState(false)
  const [showDetails, setShowDetails] = useState(false)
  const [showSources, setShowSources] = useState(false)

  const summary = metadata?.summary as string | undefined
  const confidence = metadata?.confidence as number | undefined
  const sources = metadata?.sources as Array<{ nodeId?: string; title: string; type: string }> | undefined
  const consensusLevel = metadata?.consensus_level as number | undefined

  const handleCopy = async () => {
    const textToCopy = summary ? `${summary}\n\n${content}` : content
    await navigator.clipboard.writeText(textToCopy)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="animate-scale-in px-4 py-3">
      <div className="overflow-hidden rounded-xl border border-white/6 bg-white/3">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/6">
          <div className="flex items-center gap-2">
            <div className="flex size-5 items-center justify-center rounded-md bg-primary/20">
              <Sparkles className="size-3 text-primary" />
            </div>
            <span className="text-xs font-semibold text-foreground/80">종합 분석 결과</span>
          </div>
          <TooltipProvider delayDuration={200}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7 text-muted-foreground hover:text-foreground"
                  onClick={handleCopy}
                >
                  {copied ? <Check className="size-3.5 text-emerald-400" /> : <Copy className="size-3.5" />}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="text-xs">
                {copied ? '복사됨' : '답변 복사'}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>

        <div className="p-4 space-y-4">
          {/* Summary — prominent immediate answer */}
          {summary && (
            <div className="rounded-lg bg-primary/8 border border-primary/15 px-4 py-3 animate-fade-in-up">
              <p className="text-[10px] font-medium text-primary/60 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                <Lightbulb className="size-3" />
                핵심 답변
              </p>
              <p className="text-sm font-medium leading-relaxed text-foreground/90">
                {summary}
              </p>
            </div>
          )}

          {/* Detailed reasoning — expandable */}
          {content && (
            <div>
              <button
                onClick={() => setShowDetails((v) => !v)}
                className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground transition-colors"
              >
                {showDetails ? <ChevronUp className="size-3" /> : <ChevronDown className="size-3" />}
                상세 분석 및 근거
              </button>
              {showDetails && (
                <div className="mt-2 animate-fade-in-up rounded-lg bg-white/3 border border-white/4 p-3">
                  <div className="text-[13px] leading-relaxed whitespace-pre-wrap wrap-break-word text-foreground/80">
                    {content}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Metrics */}
          {(confidence !== undefined || consensusLevel !== undefined) && (
            <div className="flex items-center gap-6 rounded-lg bg-white/3 border border-white/4 px-4 py-3">
              {confidence !== undefined && (
                <div className="flex items-center gap-3">
                  <ConfidenceRing value={confidence} />
                  <div>
                    <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                      <ShieldCheck className="size-2.5" />
                      종합 신뢰도
                    </p>
                    <p className={cn(
                      'text-xs font-semibold',
                      confidence >= 0.7 && 'text-emerald-400',
                      confidence >= 0.4 && confidence < 0.7 && 'text-yellow-400',
                      confidence < 0.4 && 'text-red-400'
                    )}>
                      {confidence >= 0.7 ? '높음' : confidence >= 0.4 ? '보통' : '낮음'}
                    </p>
                  </div>
                </div>
              )}
              {confidence !== undefined && consensusLevel !== undefined && (
                <div className="w-px h-8 bg-white/6" />
              )}
              {consensusLevel !== undefined && (
                <div className="flex items-center gap-3">
                  <ConfidenceRing value={consensusLevel} />
                  <div>
                    <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                      <BookOpen className="size-2.5" />
                      에이전트 합의도
                    </p>
                    <p className="text-xs font-semibold text-primary">
                      {consensusLevel >= 0.7 ? '강한 합의' : consensusLevel >= 0.4 ? '부분 합의' : '의견 분산'}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Sources */}
          {sources && sources.length > 0 && (
            <div>
              <button
                onClick={() => setShowSources((v) => !v)}
                className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground transition-colors"
              >
                {showSources ? <ChevronUp className="size-3" /> : <ChevronDown className="size-3" />}
                참조 출처 ({sources.length}건)
              </button>
              {showSources && (
                <div className="mt-2 flex flex-wrap gap-1.5 animate-fade-in-up">
                  {sources.map((src, i) => (
                    <Link
                      key={i}
                      href={src.nodeId ? `/ontology?node=${src.nodeId}` : '/ontology'}
                      className="group/src"
                    >
                      <Badge
                        variant="outline"
                        className="text-[10px] gap-1 hover:bg-white/6 transition-colors cursor-pointer border-white/8"
                      >
                        {src.title}
                        <ExternalLink className="size-2.5 opacity-0 group-hover/src:opacity-100 transition-opacity" />
                      </Badge>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
