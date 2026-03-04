'use client'

import { useCallback } from 'react'
import { useQAStore } from '@/store/qa-store'
import type { StreamEvent } from '@/lib/agents/types'
import type { Message } from '@/store/qa-store'

export function useAgents() {
  const {
    sessionId,
    messages,
    agentEvents,
    isStreaming,
    sessions,
    isLoadingSessions,
    isLoadingSession,
    setSessionId,
    addMessage,
    setMessages,
    addAgentEvent,
    clearAgentEvents,
    setIsStreaming,
    setSessions,
    setIsLoadingSessions,
    setIsLoadingSession,
    reset,
  } = useQAStore()

  const sendQuestion = useCallback(
    async (question: string) => {
      if (isStreaming) return

      const userMessage: Message = {
        id: crypto.randomUUID(),
        role: 'user',
        content: question,
      }
      addMessage(userMessage)
      clearAgentEvents()
      setIsStreaming(true)

      try {
        const response = await fetch('/api/qa/stream', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question, sessionId }),
        })

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`)
        }

        const reader = response.body?.getReader()
        if (!reader) throw new Error('No reader available')

        const decoder = new TextDecoder()
        let buffer = ''

        while (true) {
          const { done, value } = await reader.read()
          if (done) break

          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split('\n')
          buffer = lines.pop() ?? ''

          for (const line of lines) {
            if (!line.startsWith('data: ')) continue
            const data = line.slice(6).trim()
            if (data === '[DONE]') continue

            try {
              const event = JSON.parse(data) as StreamEvent

              if (event.metadata?.sessionId && typeof event.metadata.sessionId === 'string') {
                setSessionId(event.metadata.sessionId)
              }

              if (event.agent) {
                addAgentEvent(event)

                if (event.agent === 'synthesis' && event.type === 'result') {
                  addMessage({
                    id: crypto.randomUUID(),
                    role: 'assistant',
                    content: event.content,
                    agentTraces: event.metadata,
                  })
                }
              }
            } catch {
              // skip invalid JSON
            }
          }
        }
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : '알 수 없는 오류'
        addMessage({
          id: crypto.randomUUID(),
          role: 'assistant',
          content: `오류가 발생했습니다: ${errorMessage}`,
        })
      } finally {
        setIsStreaming(false)
      }
    },
    [
      isStreaming,
      sessionId,
      addMessage,
      clearAgentEvents,
      setIsStreaming,
      setSessionId,
      addAgentEvent,
    ]
  )

  const fetchSessions = useCallback(async () => {
    setIsLoadingSessions(true)
    try {
      const res = await fetch('/api/qa')
      const json = await res.json() as {
        success: boolean
        data?: { sessions?: Array<{ id: string; title: string | null; created_at: string; updated_at: string }> }
      }
      if (json.success && json.data?.sessions) {
        setSessions(json.data.sessions)
      }
    } finally {
      setIsLoadingSessions(false)
    }
  }, [setSessions, setIsLoadingSessions])

  const loadSession = useCallback(async (targetSessionId: string) => {
    if (isStreaming) return
    setIsLoadingSession(true)
    clearAgentEvents()

    try {
      const res = await fetch(`/api/qa?sessionId=${targetSessionId}`)
      const json = await res.json() as {
        success: boolean
        data?: {
          messages?: Array<{
            id: string
            role: 'user' | 'assistant'
            content: string
            agent_traces: Record<string, unknown> | null
          }>
        }
      }
      if (json.success && json.data?.messages) {
        setSessionId(targetSessionId)
        const mapped: Message[] = json.data.messages.map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          agentTraces: m.agent_traces ?? undefined,
        }))
        setMessages(mapped)
      }
    } finally {
      setIsLoadingSession(false)
    }
  }, [isStreaming, setSessionId, setMessages, clearAgentEvents, setIsLoadingSession])

  return {
    sessionId,
    messages,
    agentEvents,
    isStreaming,
    sessions,
    isLoadingSessions,
    isLoadingSession,
    sendQuestion,
    fetchSessions,
    loadSession,
    reset,
  }
}
