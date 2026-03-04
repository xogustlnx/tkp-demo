'use client'

import { useState } from 'react'
import { UploadZone } from '@/components/documents/upload-zone'
import { DocumentList } from '@/components/documents/document-list'

export default function DocumentsPage() {
  const [refreshKey, setRefreshKey] = useState(0)

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold">문서 관리</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          문서 업로드 및 온톨로지 변환 파이프라인
        </p>
      </div>

      <UploadZone onUploadComplete={() => setRefreshKey((k) => k + 1)} />

      <div>
        <h2 className="mb-3 text-lg font-semibold">업로드된 문서</h2>
        <DocumentList refreshKey={refreshKey} />
      </div>
    </div>
  )
}
