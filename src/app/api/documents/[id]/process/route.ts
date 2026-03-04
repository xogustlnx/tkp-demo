import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import {
  extractEntities,
  resolveEntities,
  extractRelations,
  verifyClaims,
  persistEntities,
  persistRelations,
  fetchExistingNodes,
  fetchExistingRelations,
  type ExtractedEntity,
  type ExtractedRelation,
} from '@/lib/ontology/builder'
import { generateEmbedding, formatEmbeddingForDb } from '@/lib/ontology/embeddings'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: documentId } = await params
  const supabase = await createServerSupabaseClient()

  const { data: doc, error: docError } = await supabase
    .from('documents')
    .select('*')
    .eq('id', documentId)
    .single()

  if (docError || !doc) {
    return NextResponse.json(
      { success: false, error: '문서를 찾을 수 없습니다.' },
      { status: 404 }
    )
  }

  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    async start(controller) {
      const emit = (step: string, status: string, data?: Record<string, unknown>) => {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ step, status, ...data })}\n\n`)
        )
      }

      try {
        // Step 1: Normalize — 텍스트 추출
        emit('normalize', 'running')
        await supabase
          .from('documents')
          .update({ status: 'normalizing' })
          .eq('id', documentId)

        let rawText = (doc.raw_text as string) ?? ''
        if (!rawText) {
          rawText = `[데모 모드] ${doc.title} 문서의 텍스트 내용입니다. 실제 환경에서는 PDF/Word 파서가 텍스트를 추출합니다.`
          await supabase
            .from('documents')
            .update({ raw_text: rawText })
            .eq('id', documentId)
        }
        emit('normalize', 'completed', { textLength: rawText.length })

        // Step 2: Chunk — 청킹 + 임베딩
        emit('chunk', 'running')
        await supabase
          .from('documents')
          .update({ status: 'chunking' })
          .eq('id', documentId)

        const chunks = splitIntoChunks(rawText, 512)
        for (let i = 0; i < chunks.length; i++) {
          const embedding = await generateEmbedding(chunks[i])

          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const insertData: Record<string, any> = {
            document_id: documentId,
            chunk_index: i,
            content: chunks[i],
            token_count: estimateTokens(chunks[i]),
            content_hash: simpleHash(chunks[i]),
          }
          if (embedding) {
            insertData.embedding = formatEmbeddingForDb(embedding)
          }

          await supabase.from('document_chunks').insert(insertData)
        }

        await supabase
          .from('documents')
          .update({ chunk_count: chunks.length })
          .eq('id', documentId)
        emit('chunk', 'completed', { chunkCount: chunks.length })

        // Step 3: Extract — 엔티티 추출 (Entity Extraction)
        emit('propose', 'running')
        await supabase
          .from('documents')
          .update({ status: 'extracting' })
          .eq('id', documentId)

        const allEntities = []
        for (const chunk of chunks) {
          const entities = await extractEntities(chunk)
          allEntities.push(...entities)
        }

        // Deduplicate by name
        const uniqueEntities = deduplicateEntities(allEntities)
        emit('propose', 'completed', { conceptCount: uniqueEntities.length })

        // Step 4: Resolve + Relate — 엔티티 해소 & 관계 추출
        emit('analyze', 'running')
        await supabase
          .from('documents')
          .update({ status: 'analyzing' })
          .eq('id', documentId)

        // Entity Resolution: 기존 그래프 대조
        const existingNodes = await fetchExistingNodes()
        const resolutions = await resolveEntities(uniqueEntities, existingNodes)

        // Persist entities
        const nameToId = await persistEntities(uniqueEntities, resolutions, documentId)
        const entityNames = [...nameToId.keys()]

        // Relation Extraction: 기존 관계 참조
        const existingRelations = await fetchExistingRelations()
        const allRelations = []
        for (const chunk of chunks) {
          const relations = await extractRelations(entityNames, chunk, existingRelations)
          allRelations.push(...relations)
        }

        // Deduplicate relations
        const uniqueRelations = deduplicateRelations(allRelations)

        emit('analyze', 'completed', { relationCount: uniqueRelations.length })

        // Step 5: Verify — 클레임 검증
        emit('verify', 'running')
        await supabase
          .from('documents')
          .update({ status: 'verifying' })
          .eq('id', documentId)

        const verifications = await verifyClaims(uniqueRelations, existingRelations)

        // Persist verified relations
        const edgeCount = await persistRelations(uniqueRelations, verifications, nameToId)

        const verifiedCount = verifications.filter(v => v.verified).length
        const rejectedCount = verifications.filter(v => !v.verified).length
        emit('verify', 'completed', { verified: verifiedCount, rejected: rejectedCount })

        // Step 6: Complete
        await supabase
          .from('documents')
          .update({
            status: 'completed',
            extracted_concepts: uniqueEntities.length,
            extracted_relations: edgeCount,
          })
          .eq('id', documentId)
        emit('review', 'completed', {
          status: 'completed',
          totalEntities: uniqueEntities.length,
          totalEdges: edgeCount,
          mergedEntities: resolutions.filter(r => r.action === 'merge').length,
          newEntities: resolutions.filter(r => r.action === 'create').length,
        })

      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error'
        emit('error', 'failed', { message })
        await supabase
          .from('documents')
          .update({ status: 'failed', error_message: message })
          .eq('id', documentId)
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  })
}

// --- Helpers ---

function splitIntoChunks(text: string, maxTokens: number): string[] {
  const words = text.split(/\s+/)
  const chunks: string[] = []
  let current: string[] = []
  let currentTokens = 0

  for (const word of words) {
    const wordTokens = Math.ceil(word.length / 4)
    if (currentTokens + wordTokens > maxTokens && current.length > 0) {
      chunks.push(current.join(' '))
      current = []
      currentTokens = 0
    }
    current.push(word)
    currentTokens += wordTokens
  }

  if (current.length > 0) {
    chunks.push(current.join(' '))
  }

  return chunks
}

function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4)
}

function simpleHash(text: string): string {
  let hash = 0
  for (let i = 0; i < text.length; i++) {
    const char = text.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash |= 0
  }
  return Math.abs(hash).toString(36)
}

function deduplicateEntities(entities: ExtractedEntity[]): ExtractedEntity[] {
  const seen = new Map<string, ExtractedEntity>()
  for (const entity of entities) {
    const key = entity.name.toLowerCase()
    const existing = seen.get(key)
    if (!existing || entity.confidence > existing.confidence) {
      seen.set(key, entity)
    }
  }
  return [...seen.values()]
}

function deduplicateRelations(relations: ExtractedRelation[]): ExtractedRelation[] {
  const seen = new Map<string, ExtractedRelation>()
  for (const rel of relations) {
    const key = `${rel.source}|${rel.target}|${rel.type}`.toLowerCase()
    const existing = seen.get(key)
    if (!existing || rel.confidence > existing.confidence) {
      seen.set(key, rel)
    }
  }
  return [...seen.values()]
}
