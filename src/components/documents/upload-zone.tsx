'use client'

import { useState, useCallback } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Upload, FileText, CheckCircle2, AlertCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

interface UploadZoneProps {
  onUploadComplete?: () => void
}

export function UploadZone({ onUploadComplete }: UploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null)

  const handleUpload = useCallback(
    async (file: File) => {
      setUploading(true)
      setProgress(20)
      setResult(null)

      try {
        const formData = new FormData()
        formData.append('file', file)

        setProgress(50)
        const res = await fetch('/api/documents', {
          method: 'POST',
          body: formData,
        })

        setProgress(80)
        const json = await res.json()

        if (json.success) {
          setProgress(100)
          setResult({ success: true, message: `${file.name} 업로드 완료` })
          onUploadComplete?.()
        } else {
          setResult({ success: false, message: json.error ?? '업로드 실패' })
        }
      } catch {
        setResult({ success: false, message: '네트워크 오류가 발생했습니다' })
      } finally {
        setUploading(false)
        setTimeout(() => {
          setProgress(0)
          setResult(null)
        }, 3000)
      }
    },
    [onUploadComplete]
  )

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragging(false)
      const file = e.dataTransfer.files[0]
      if (file) handleUpload(file)
    },
    [handleUpload]
  )

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (file) handleUpload(file)
    },
    [handleUpload]
  )

  return (
    <Card
      className={cn(
        'border-2 border-dashed transition-colors',
        isDragging && 'border-primary bg-primary/5',
        uploading && 'pointer-events-none opacity-60'
      )}
      onDragOver={(e) => {
        e.preventDefault()
        setIsDragging(true)
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
    >
      <CardContent className="flex flex-col items-center gap-3 py-8">
        {result ? (
          <>
            {result.success ? (
              <CheckCircle2 className="size-10 text-green-600" />
            ) : (
              <AlertCircle className="size-10 text-red-600" />
            )}
            <p className="text-sm font-medium">{result.message}</p>
          </>
        ) : (
          <>
            <Upload className="size-10 text-muted-foreground" />
            <div className="text-center">
              <p className="text-sm font-medium">
                파일을 드래그하거나 클릭하여 업로드
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                PDF, DOCX, XLSX, TXT (최대 50MB)
              </p>
            </div>
            <Button variant="outline" size="sm" asChild>
              <label className="cursor-pointer">
                <FileText className="mr-2 size-4" />
                파일 선택
                <input
                  type="file"
                  className="hidden"
                  accept=".pdf,.docx,.xlsx,.txt"
                  onChange={handleFileInput}
                  disabled={uploading}
                />
              </label>
            </Button>
          </>
        )}
        {uploading && (
          <div className="w-full max-w-xs">
            <Progress value={progress} className="h-2" />
            <p className="mt-1 text-center text-xs text-muted-foreground">
              업로드 중... {progress}%
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
