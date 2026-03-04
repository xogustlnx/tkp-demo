'use client'

import { useEffect, useState, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import {
  ArrowLeft,
  Play,
  CheckCircle2,
  Loader2,
  Clock,
  AlertCircle,
} from 'lucide-react'
import { PIPELINE_STEPS } from '@/lib/constants'

interface Document {
  id: string
  title: string
  file_name: string
  file_type: string
  file_size: number
  status: string
  chunk_count: number
  extracted_concepts: number
  extracted_relations: number
  created_at: string
}

interface PipelineEvent {
  step: string
  status: string
  conceptCount?: number
  relationCount?: number
  chunkCount?: number
  textLength?: number
}

export default function DocumentDetailPage() {
  const params = useParams()
  const router = useRouter()
  const documentId = params.id as string
  const [doc, setDoc] = useState<Document | null>(null)
  const [processing, setProcessing] = useState(false)
  const [pipelineEvents, setPipelineEvents] = useState<PipelineEvent[]>([])
  const [currentStep, setCurrentStep] = useState<string | null>(null)

  useEffect(() => {
    async function fetchDoc() {
      const res = await fetch(`/api/documents`)
      const json = await res.json()
      if (json.success) {
        const found = json.data.find((d: Document) => d.id === documentId)
        if (found) setDoc(found)
      }
    }
    fetchDoc()
  }, [documentId])

  const startPipeline = useCallback(async () => {
    setProcessing(true)
    setPipelineEvents([])

    try {
      const res = await fetch(`/api/documents/${documentId}/process`, {
        method: 'POST',
      })

      const reader = res.body?.getReader()
      if (!reader) return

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
          try {
            const event = JSON.parse(line.slice(6)) as PipelineEvent
            setPipelineEvents((prev) => [...prev, event])
            if (event.status === 'running') {
              setCurrentStep(event.step)
            }
            if (event.status === 'completed') {
              setCurrentStep(null)
            }
          } catch {
            // skip
          }
        }
      }
    } finally {
      setProcessing(false)
      // Refresh document data
      const res = await fetch(`/api/documents`)
      const json = await res.json()
      if (json.success) {
        const found = json.data.find((d: Document) => d.id === documentId)
        if (found) setDoc(found)
      }
    }
  }, [documentId])

  if (!doc) {
    return (
      <div className="flex items-center justify-center p-6">
        <p className="text-muted-foreground">문서를 로딩 중...</p>
      </div>
    )
  }

  const completedSteps = PIPELINE_STEPS.filter((step) =>
    pipelineEvents.some(
      (e) => e.step === step.name && e.status === 'completed'
    )
  )
  const progress = (completedSteps.length / PIPELINE_STEPS.length) * 100

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft className="size-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold">{doc.title}</h1>
          <p className="text-sm text-muted-foreground">
            {doc.file_name} · {doc.file_type.toUpperCase()}
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">상태</CardTitle>
          </CardHeader>
          <CardContent>
            <Badge className="text-sm">{doc.status}</Badge>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">추출된 개념</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{doc.extracted_concepts}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">추출된 관계</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{doc.extracted_relations}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">변환 파이프라인</CardTitle>
            {doc.status === 'uploaded' && !processing && (
              <Button size="sm" onClick={startPipeline}>
                <Play className="mr-1 size-4" />
                파이프라인 시작
              </Button>
            )}
          </div>
          {processing && (
            <Progress value={progress} className="mt-2 h-2" />
          )}
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {PIPELINE_STEPS.map((step, i) => {
              const isCompleted = pipelineEvents.some(
                (e) => e.step === step.name && e.status === 'completed'
              )
              const isRunning = currentStep === step.name
              const isFailed = pipelineEvents.some(
                (e) => e.step === step.name && e.status === 'failed'
              )
              const event = pipelineEvents.find(
                (e) => e.step === step.name && e.status === 'completed'
              )

              return (
                <div key={step.name}>
                  <div className="flex items-center gap-3">
                    <div className="flex size-8 items-center justify-center rounded-full border">
                      {isCompleted ? (
                        <CheckCircle2 className="size-4 text-green-600" />
                      ) : isRunning ? (
                        <Loader2 className="size-4 animate-spin text-blue-600" />
                      ) : isFailed ? (
                        <AlertCircle className="size-4 text-red-600" />
                      ) : (
                        <Clock className="size-4 text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">
                        {i + 1}. {step.label}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {step.description}
                      </p>
                    </div>
                    {event && (
                      <div className="flex gap-1">
                        {event.chunkCount !== undefined && (
                          <Badge variant="secondary" className="text-[10px]">
                            {event.chunkCount} 청크
                          </Badge>
                        )}
                        {event.conceptCount !== undefined && (
                          <Badge variant="secondary" className="text-[10px]">
                            {event.conceptCount} 개념
                          </Badge>
                        )}
                        {event.relationCount !== undefined && (
                          <Badge variant="secondary" className="text-[10px]">
                            {event.relationCount} 관계
                          </Badge>
                        )}
                      </div>
                    )}
                  </div>
                  {i < PIPELINE_STEPS.length - 1 && (
                    <Separator className="ml-4 mt-2" />
                  )}
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
