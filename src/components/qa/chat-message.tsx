'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { User, Bot, Copy, Check, Sparkles } from 'lucide-react'

interface ChatMessageProps {
  role: 'user' | 'assistant'
  content: string
  agentTraces?: Record<string, unknown>
  isSynthesis?: boolean
}

export function ChatMessage({ role, content, agentTraces, isSynthesis }: ChatMessageProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const confidence = agentTraces?.confidence as number | undefined
  const sources = agentTraces?.sources as Array<{ title: string; type: string }> | undefined

  return (
    <div
      className={cn(
        'group animate-fade-in-up flex gap-3 px-4 py-3',
        role === 'user' ? 'justify-end' : 'justify-start'
      )}
    >
      {role === 'assistant' && (
        <Avatar className="size-8 shrink-0 mt-0.5">
          <AvatarFallback className={cn(
            'text-white',
            isSynthesis
              ? 'bg-linear-to-br from-primary to-indigo-500'
              : 'bg-white/10 text-foreground/70'
          )}>
            {isSynthesis ? <Sparkles className="size-4" /> : <Bot className="size-4" />}
          </AvatarFallback>
        </Avatar>
      )}

      <div className={cn('max-w-[80%] space-y-2', role === 'user' && 'order-first')}>
        {/* Confidence indicator for synthesis */}
        {role === 'assistant' && isSynthesis && confidence !== undefined && (
          <div className="flex items-center gap-2">
            <Badge
              variant="outline"
              className={cn(
                'text-[10px] gap-1',
                confidence >= 0.7 && 'border-emerald-500/30 text-emerald-400 bg-emerald-500/10',
                confidence >= 0.4 && confidence < 0.7 && 'border-yellow-500/30 text-yellow-400 bg-yellow-500/10',
                confidence < 0.4 && 'border-red-500/30 text-red-400 bg-red-500/10'
              )}
            >
              <Sparkles className="size-2.5" />
              종합 신뢰도 {Math.round(confidence * 100)}%
            </Badge>
          </div>
        )}

        {/* Message bubble */}
        <div
          className={cn(
            'relative rounded-2xl px-4 py-2.5 text-sm',
            role === 'user'
              ? 'bg-primary text-primary-foreground rounded-br-md'
              : 'bg-white/5 border border-white/6 rounded-bl-md'
          )}
        >
          <div className="whitespace-pre-wrap leading-relaxed">{content}</div>

          {/* Copy button (appears on hover) */}
          {role === 'assistant' && (
            <TooltipProvider delayDuration={200}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute -right-10 top-1 size-7 opacity-0 transition-opacity group-hover:opacity-100"
                    onClick={handleCopy}
                  >
                    {copied ? (
                      <Check className="size-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="size-3.5 text-muted-foreground" />
                    )}
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="right" className="text-xs">
                  {copied ? '복사됨' : '복사'}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
        </div>

        {/* Source badges */}
        {role === 'assistant' && isSynthesis && sources && sources.length > 0 && (
          <div className="flex flex-wrap gap-1 pl-1">
            <span className="text-[10px] text-muted-foreground mr-1">참조:</span>
            {sources.slice(0, 5).map((src, i) => (
              <Badge
                key={i}
                variant="outline"
                className="text-[10px] px-1.5 py-0 h-4 font-normal border-white/8"
              >
                {src.title}
              </Badge>
            ))}
            {sources.length > 5 && (
              <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 font-normal border-white/8">
                +{sources.length - 5}
              </Badge>
            )}
          </div>
        )}
      </div>

      {role === 'user' && (
        <Avatar className="size-8 shrink-0 mt-0.5">
          <AvatarFallback className="bg-primary/20 text-primary">
            <User className="size-4" />
          </AvatarFallback>
        </Avatar>
      )}
    </div>
  )
}
