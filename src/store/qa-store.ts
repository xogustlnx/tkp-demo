import { create } from 'zustand'
import type { StreamEvent } from '@/lib/agents/types'

export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  agentTraces?: Record<string, unknown>
}

export interface QASession {
  id: string
  title: string | null
  created_at: string
  updated_at: string
}

interface QAState {
  sessionId: string | null
  messages: Message[]
  agentEvents: StreamEvent[]
  isStreaming: boolean
  sessions: QASession[]
  isLoadingSessions: boolean
  isLoadingSession: boolean

  setSessionId: (id: string | null) => void
  addMessage: (message: Message) => void
  setMessages: (messages: Message[]) => void
  addAgentEvent: (event: StreamEvent) => void
  clearAgentEvents: () => void
  setIsStreaming: (streaming: boolean) => void
  setSessions: (sessions: QASession[]) => void
  setIsLoadingSessions: (loading: boolean) => void
  setIsLoadingSession: (loading: boolean) => void
  reset: () => void
}

export const useQAStore = create<QAState>((set) => ({
  sessionId: null,
  messages: [],
  agentEvents: [],
  isStreaming: false,
  sessions: [],
  isLoadingSessions: false,
  isLoadingSession: false,

  setSessionId: (id) => set({ sessionId: id }),
  addMessage: (message) =>
    set((state) => ({ messages: [...state.messages, message] })),
  setMessages: (messages) => set({ messages }),
  addAgentEvent: (event) =>
    set((state) => ({ agentEvents: [...state.agentEvents, event] })),
  clearAgentEvents: () => set({ agentEvents: [] }),
  setIsStreaming: (streaming) => set({ isStreaming: streaming }),
  setSessions: (sessions) => set({ sessions }),
  setIsLoadingSessions: (loading) => set({ isLoadingSessions: loading }),
  setIsLoadingSession: (loading) => set({ isLoadingSession: loading }),
  reset: () =>
    set({ sessionId: null, messages: [], agentEvents: [], isStreaming: false }),
}))
