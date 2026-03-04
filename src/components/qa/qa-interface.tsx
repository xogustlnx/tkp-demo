'use client'

import { useState, useRef, useEffect } from 'react'
import { useAgents } from '@/hooks/use-agents'
import { ChatMessage } from './chat-message'
import { AgentPanel } from './agent-panel'
import { AgentOrchestra } from './agent-orchestra'
import { SynthesisResult } from './synthesis-result'
import { SessionHistory } from './session-history'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import {
  Send,
  Loader2,
  PanelRightOpen,
  PanelRightClose,
  RotateCcw,
  Sparkles,
  Zap,
  MessageSquareText,
  AlertTriangle,
  Clock,
} from 'lucide-react'
import type { AgentName } from '@/lib/agents/types'
import { AGENT_COLORS, AGENT_AVATARS } from '@/lib/constants'

const AGENT_ORDER: AgentName[] = ['forge', 'distill', 'alloy', 'arbiter', 'synthesis']

const SAMPLE_QUESTIONS = [
  {
    icon: Zap,
    category: '용접 결함',
    question: '탄소강 용접 시 수소 취성이 발생하는 원인은?',
    color: 'text-orange-400',
  },
  {
    icon: MessageSquareText,
    category: '작업 절차',
    question: 'SUS 316L 파이프 용접 시 예열 온도는?',
    color: 'text-blue-400',
  },
  {
    icon: AlertTriangle,
    category: '품질 관리',
    question: 'HAZ 경도가 규격을 초과하면 어떻게 조치하나요?',
    color: 'text-red-400',
  },
]

const AGENT_SHOWCASE = [
  { name: 'Forge', key: 'forge' as AgentName, desc: '귀납적 추론', color: AGENT_COLORS.forge },
  { name: 'Distill', key: 'distill' as AgentName, desc: '연역적 추론', color: AGENT_COLORS.distill },
  { name: 'Alloy', key: 'alloy' as AgentName, desc: '안전 분석', color: AGENT_COLORS.alloy },
  { name: 'Arbiter', key: 'arbiter' as AgentName, desc: '중재 평가', color: AGENT_COLORS.arbiter },
  { name: 'Synthesis', key: 'synthesis' as AgentName, desc: '최종 종합', color: AGENT_COLORS.synthesis },
]

export function QAInterface() {
  const {
    sessionId,
    messages,
    agentEvents,
    isStreaming,
    sessions,
    isLoadingSessions,
    sendQuestion,
    fetchSessions,
    loadSession,
    reset,
  } = useAgents()
  const [input, setInput] = useState('')
  const [showAgents, setShowAgents] = useState(true)
  const [showHistory, setShowHistory] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, agentEvents])

  const handleSubmit = () => {
    const trimmed = input.trim()
    if (!trimmed || isStreaming) return
    setInput('')
    sendQuestion(trimmed)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  const hasActivity = isStreaming || agentEvents.length > 0

  return (
    <div className="flex h-full overflow-hidden">
      {/* Chat Area */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {/* Orchestra Bar */}
        <AgentOrchestra events={agentEvents} isStreaming={isStreaming} />

        {/* Toolbar */}
        <div className="flex items-center justify-between border-b border-white/6 px-4 py-2">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-medium">지식 Q&A</h2>
            {isStreaming && (
              <Badge variant="secondary" className="gap-1 text-[10px]">
                <Loader2 className="size-3 animate-spin" />
                에이전트 분석 중
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" onClick={() => setShowHistory(true)} title="대화 기록">
              <Clock className="size-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={reset} title="새 대화">
              <RotateCcw className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowAgents((v) => !v)}
              title={showAgents ? '에이전트 패널 숨기기' : '에이전트 패널 보기'}
            >
              {showAgents ? (
                <PanelRightClose className="size-4" />
              ) : (
                <PanelRightOpen className="size-4" />
              )}
            </Button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 min-h-0 overflow-y-auto" ref={scrollRef}>
          <div className="mx-auto max-w-3xl py-4">
            {/* Empty State */}
            {messages.length === 0 && !hasActivity && (
              <div className="flex flex-col items-center justify-center gap-8 px-4 py-16 text-center animate-fade-in-up">
                {/* Agent showcase */}
                <div className="flex items-center gap-5">
                  {AGENT_SHOWCASE.map((agent, i) => (
                    <div
                      key={agent.name}
                      className="flex flex-col items-center gap-2 animate-fade-in-up"
                      style={{ animationDelay: `${i * 80}ms` }}
                    >
                      <div className="relative group">
                        <div
                          className="absolute -inset-0.5 rounded-full opacity-60 blur-sm transition-opacity group-hover:opacity-100"
                          style={{ background: agent.color }}
                        />
                        <img
                          src={AGENT_AVATARS[agent.key]}
                          alt={agent.name}
                          className="relative size-14 rounded-full object-cover ring-2 ring-white/10 transition-transform group-hover:scale-105"
                        />
                      </div>
                      <div className="text-center">
                        <p className="text-[11px] font-semibold text-foreground/80">{agent.name}</p>
                        <p className="text-[9px] text-muted-foreground">{agent.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Title */}
                <div className="space-y-3">
                  <Badge variant="outline" className="gap-1.5 text-xs px-3 py-1 border-primary/30 text-primary">
                    <Sparkles className="size-3" />
                    5개 전문 AI 에이전트
                  </Badge>
                  <h3 className="text-xl font-semibold tracking-tight">
                    산업 현장 지식에 대해 질문하세요
                  </h3>
                  <p className="text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
                    경험 기반 귀납, 규격 기반 연역, 안전 분석을 동시 수행하고<br />
                    AI 중재자가 교차 검증하여 신뢰할 수 있는 답변을 제공합니다
                  </p>
                </div>

                {/* Sample questions */}
                <div className="grid w-full max-w-xl gap-2 sm:grid-cols-3">
                  {SAMPLE_QUESTIONS.map((sq) => (
                    <button
                      key={sq.question}
                      onClick={() => sendQuestion(sq.question)}
                      className="group flex flex-col gap-2 rounded-xl border border-white/6 bg-white/3 p-3.5 text-left transition-all hover:border-primary/20 hover:bg-white/5"
                    >
                      <div className="flex items-center gap-1.5">
                        <sq.icon className={`size-3.5 ${sq.color}`} />
                        <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                          {sq.category}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-foreground/60 group-hover:text-foreground/80 transition-colors">
                        {sq.question}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Chat messages */}
            {messages.map((msg) => {
              const isSynthesisMsg = msg.role === 'assistant' && msg.agentTraces !== undefined

              if (isSynthesisMsg) {
                return (
                  <SynthesisResult
                    key={msg.id}
                    content={msg.content}
                    metadata={msg.agentTraces}
                  />
                )
              }

              return (
                <ChatMessage
                  key={msg.id}
                  role={msg.role}
                  content={msg.content}
                  agentTraces={msg.agentTraces}
                />
              )
            })}
          </div>
        </div>

        {/* Input */}
        <div className="border-t border-white/6 bg-background/80 backdrop-blur-sm p-4">
          <div className="mx-auto flex max-w-3xl gap-2">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="질문을 입력하세요... (Shift+Enter로 줄바꿈)"
              className="min-h-[44px] max-h-[120px] resize-none rounded-xl border-white/8 bg-white/5 focus:border-primary/40"
              rows={1}
              disabled={isStreaming}
            />
            <Button
              onClick={handleSubmit}
              disabled={!input.trim() || isStreaming}
              size="icon"
              className="shrink-0 rounded-xl"
            >
              {isStreaming ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Send className="size-4" />
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Agent Panel */}
      {showAgents && (
        <div className="hidden w-72 shrink-0 flex-col overflow-hidden border-l border-white/6 bg-white/2 lg:flex">
          <div className="shrink-0 border-b border-white/6 px-4 py-3">
            <div className="flex items-center gap-2">
              <div className="flex size-6 items-center justify-center rounded-md bg-primary/15">
                <Sparkles className="size-3.5 text-primary" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold">에이전트 추론 과정</h3>
                <p className="text-[10px] text-muted-foreground">
                  실시간 다중 에이전트 분석
                </p>
              </div>
            </div>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
            <div className="flex w-full flex-col gap-2 p-3">
              {(() => {
                const activeAgents = AGENT_ORDER.filter(
                  (name) => agentEvents.some((e) => e.agent === name)
                )
                if (activeAgents.length === 0) {
                  return (
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                      <p className="text-[11px] text-muted-foreground/30">
                        질문을 입력하면<br />에이전트가 활성화됩니다
                      </p>
                    </div>
                  )
                }
                return activeAgents.map((name, index) => (
                  <div
                    key={name}
                    className="min-w-0 animate-slide-in-right"
                    style={{ animationDelay: `${index * 150}ms` }}
                  >
                    <AgentPanel
                      agentName={name}
                      events={agentEvents}
                    />
                  </div>
                ))
              })()}
            </div>
          </div>
        </div>
      )}

      {/* Session History Sheet */}
      <Sheet open={showHistory} onOpenChange={setShowHistory}>
        <SheetContent side="left" className="w-72 p-0">
          <SheetTitle className="sr-only">대화 기록</SheetTitle>
          <SessionHistory
            sessions={sessions}
            currentSessionId={sessionId}
            isLoading={isLoadingSessions}
            onSelectSession={(id) => {
              loadSession(id)
              setShowHistory(false)
            }}
            onNewSession={() => {
              reset()
              setShowHistory(false)
            }}
            onRefresh={fetchSessions}
          />
        </SheetContent>
      </Sheet>
    </div>
  )
}
