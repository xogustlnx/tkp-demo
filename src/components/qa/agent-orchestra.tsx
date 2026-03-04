'use client'

import { cn } from '@/lib/utils'
import { AGENT_NAMES, AGENT_COLORS, AGENT_DESCRIPTIONS, AGENT_AVATARS } from '@/lib/constants'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { Check } from 'lucide-react'
import type { StreamEvent, AgentName } from '@/lib/agents/types'

const PHASES = [
  { label: 'Phase 1 — 병렬 분석', agents: ['forge', 'distill', 'alloy'] as AgentName[] },
  { label: 'Phase 2 — 중재', agents: ['arbiter'] as AgentName[] },
  { label: 'Phase 3 — 종합', agents: ['synthesis'] as AgentName[] },
]

type AgentStatus = 'idle' | 'thinking' | 'done' | 'error'

function getAgentStatus(agent: AgentName, events: StreamEvent[]): AgentStatus {
  const agentEvents = events.filter((e) => e.agent === agent)
  if (agentEvents.length === 0) return 'idle'
  if (agentEvents.some((e) => e.type === 'error')) return 'error'
  if (agentEvents.some((e) => e.type === 'result')) return 'done'
  return 'thinking'
}

interface AgentOrchestraProps {
  events: StreamEvent[]
  isStreaming: boolean
}

export function AgentOrchestra({ events, isStreaming }: AgentOrchestraProps) {
  if (!isStreaming && events.length === 0) return null

  return (
    <TooltipProvider delayDuration={200}>
      <div className="border-b border-white/6 bg-white/3 px-4 py-3">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-2">
          {PHASES.map((phase, phaseIdx) => (
            <div key={phase.label} className="flex items-center gap-2">
              <div className="flex items-center gap-1.5">
                {phase.agents.map((agent) => {
                  const status = getAgentStatus(agent, events)
                  const color = AGENT_COLORS[agent]

                  return (
                    <Tooltip key={agent}>
                      <TooltipTrigger asChild>
                        <div
                          className={cn(
                            'relative flex items-center gap-1.5 rounded-full pl-1 pr-2.5 py-1 text-xs font-medium transition-all duration-300',
                            status === 'idle' && 'bg-white/6 text-muted-foreground',
                            status === 'thinking' && 'animate-pulse-glow text-white',
                            status === 'done' && 'text-white',
                            status === 'error' && 'bg-red-500/15 text-red-400'
                          )}
                          style={{
                            backgroundColor: status === 'thinking' || status === 'done' ? `${color}cc` : undefined,
                            ['--glow-color' as string]: status === 'thinking' ? `${color}44` : undefined,
                          }}
                        >
                          <div className="relative">
                            <img
                              src={AGENT_AVATARS[agent]}
                              alt={AGENT_NAMES[agent]}
                              className={cn(
                                'size-5 rounded-full object-cover',
                                status === 'idle' && 'opacity-50 grayscale',
                              )}
                            />
                            {status === 'done' && (
                              <div className="absolute -bottom-0.5 -right-0.5 flex size-3 items-center justify-center rounded-full bg-white">
                                <Check className="size-2 text-emerald-600" />
                              </div>
                            )}
                          </div>
                          <span className="hidden sm:inline">{AGENT_NAMES[agent]}</span>
                          {status === 'thinking' && (
                            <span className="flex gap-0.5">
                              <span className="animate-dot-pulse size-1 rounded-full bg-current" style={{ animationDelay: '0ms' }} />
                              <span className="animate-dot-pulse size-1 rounded-full bg-current" style={{ animationDelay: '200ms' }} />
                              <span className="animate-dot-pulse size-1 rounded-full bg-current" style={{ animationDelay: '400ms' }} />
                            </span>
                          )}
                        </div>
                      </TooltipTrigger>
                      <TooltipContent side="bottom" className="text-xs">
                        <p className="font-medium">{AGENT_NAMES[agent]}</p>
                        <p className="text-muted-foreground">{AGENT_DESCRIPTIONS[agent]}</p>
                      </TooltipContent>
                    </Tooltip>
                  )
                })}
              </div>

              {phaseIdx < PHASES.length - 1 && (
                <svg width="32" height="12" viewBox="0 0 32 12" className="shrink-0 text-white/20">
                  <line
                    x1="0" y1="6" x2="24" y2="6"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeDasharray="4 3"
                    className={cn(
                      events.length > 0 && 'animate-flow-dash'
                    )}
                  />
                  <polygon points="24,2 32,6 24,10" fill="currentColor" />
                </svg>
              )}
            </div>
          ))}
        </div>
      </div>
    </TooltipProvider>
  )
}
