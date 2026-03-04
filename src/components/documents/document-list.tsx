'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { FileText, FileSpreadsheet, File, ArrowRight } from 'lucide-react'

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

const STATUS_LABELS: Record<string, string> = {
  uploaded: '업로드 완료',
  normalizing: '정규화 중',
  chunking: '청크 분할 중',
  extracting: '개념 추출 중',
  analyzing: '관계 분석 중',
  verifying: '검증 중',
  review_pending: '검토 대기',
  completed: '완료',
  failed: '실패',
}

const STATUS_VARIANTS: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  uploaded: 'outline',
  normalizing: 'secondary',
  chunking: 'secondary',
  extracting: 'secondary',
  analyzing: 'secondary',
  verifying: 'secondary',
  review_pending: 'default',
  completed: 'default',
  failed: 'destructive',
}

function getFileIcon(type: string) {
  switch (type) {
    case 'pdf':
      return <FileText className="size-5 text-red-500" />
    case 'xlsx':
      return <FileSpreadsheet className="size-5 text-green-500" />
    case 'docx':
      return <FileText className="size-5 text-blue-500" />
    default:
      return <File className="size-5 text-gray-500" />
  }
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

interface DocumentListProps {
  refreshKey?: number
}

export function DocumentList({ refreshKey }: DocumentListProps) {
  const [documents, setDocuments] = useState<Document[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchDocs() {
      try {
        const res = await fetch('/api/documents')
        const json = await res.json()
        if (json.success) {
          setDocuments(json.data)
        }
      } catch {
        // silent fail
      } finally {
        setLoading(false)
      }
    }
    fetchDocs()
  }, [refreshKey])

  if (loading) {
    return (
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-36" />
        ))}
      </div>
    )
  }

  if (documents.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-2 py-12">
          <FileText className="size-10 text-muted-foreground" />
          <p className="font-medium">문서가 없습니다</p>
          <p className="text-sm text-muted-foreground">
            위에서 파일을 업로드하여 시작하세요
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {documents.map((doc) => (
        <Card key={doc.id} className="hover:border-primary/50 transition-colors">
          <CardHeader className="pb-2">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                {getFileIcon(doc.file_type)}
                <CardTitle className="text-sm line-clamp-1">
                  {doc.title}
                </CardTitle>
              </div>
              <Badge variant={STATUS_VARIANTS[doc.status] ?? 'outline'} className="text-[10px] shrink-0">
                {STATUS_LABELS[doc.status] ?? doc.status}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{formatFileSize(doc.file_size)}</span>
              <span>{new Date(doc.created_at).toLocaleDateString('ko-KR')}</span>
            </div>
            {doc.status === 'completed' && (
              <div className="mt-2 flex gap-2">
                <Badge variant="secondary" className="text-[10px]">
                  개념 {doc.extracted_concepts}
                </Badge>
                <Badge variant="secondary" className="text-[10px]">
                  관계 {doc.extracted_relations}
                </Badge>
              </div>
            )}
            <div className="mt-3">
              <Link href={`/documents/${doc.id}`}>
                <Button variant="ghost" size="sm" className="h-7 w-full text-xs">
                  상세 보기
                  <ArrowRight className="ml-1 size-3" />
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
