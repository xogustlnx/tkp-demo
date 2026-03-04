'use client'

import { useEffect } from 'react'
import { cn } from '@/lib/utils'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Button } from '@/components/ui/button'
import { MessageSquare, Plus } from 'lucide-react'
import type { QASession } from '@/store/qa-store'

interface SessionHistoryProps {
  sessions: QASession[]
  currentSessionId: string | null
  isLoading: boolean
  onSelectSession: (sessionId: string) => void
  onNewSession: () => void
  onRefresh: () => void
}

function formatRelativeTime(dateStr: string): string {
  const now = Date.now()
  const then = new Date(dateStr).getTime()
  const diffMs = now - then
  const diffMin = Math.floor(diffMs / 60_000)
  const diffHour = Math.floor(diffMs / 3_600_000)
  const diffDay = Math.floor(diffMs / 86_400_000)

  if (diffMin < 1) return '방금 전'
  if (diffMin < 60) return `${diffMin}분 전`
  if (diffHour < 24) return `${diffHour}시간 전`
  if (diffDay < 30) return `${diffDay}일 전`
  return new Date(dateStr).toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' })
}

export function SessionHistory({
  sessions,
  currentSessionId,
  isLoading,
  onSelectSession,
  onNewSession,
  onRefresh,
}: SessionHistoryProps) {
  useEffect(() => {
    onRefresh()
  }, [onRefresh])

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/6 px-4 py-3">
        <span className="text-sm font-semibold">대화 기록</span>
        <Button variant="ghost" size="icon" className="size-7" onClick={onNewSession} title="새 대화">
          <Plus className="size-3.5" />
        </Button>
      </div>

      {/* Session list */}
      <ScrollArea className="flex-1">
        <div className="flex flex-col gap-0.5 p-2">
          {isLoading && (
            <>
              {[1, 2, 3].map((i) => (
                <div key={i} className="rounded-lg px-3 py-2.5 space-y-1.5">
                  <div className="h-3 w-3/4 rounded bg-white/6 animate-shimmer" />
                  <div className="h-2 w-1/3 rounded bg-white/4 animate-shimmer" style={{ animationDelay: '200ms' }} />
                </div>
              ))}
            </>
          )}

          {!isLoading && sessions.length === 0 && (
            <div className="py-8 text-center">
              <p className="text-[11px] text-muted-foreground/40">
                대화 기록이 없습니다
              </p>
            </div>
          )}

          {sessions.map((session) => (
            <button
              key={session.id}
              onClick={() => onSelectSession(session.id)}
              className={cn(
                'w-full text-left rounded-lg px-3 py-2.5 transition-colors',
                currentSessionId === session.id
                  ? 'bg-primary/10 text-foreground'
                  : 'text-muted-foreground hover:bg-white/5 hover:text-foreground',
              )}
            >
              <div className="flex items-center gap-2">
                <MessageSquare className="size-3 shrink-0" />
                <p className="truncate text-[11px] font-medium">
                  {session.title ?? '새 대화'}
                </p>
              </div>
              <p className="text-[9px] text-muted-foreground/40 mt-0.5 pl-5">
                {formatRelativeTime(session.updated_at)}
              </p>
            </button>
          ))}
        </div>
      </ScrollArea>
    </div>
  )
}
