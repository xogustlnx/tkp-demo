import OpenAI from 'openai'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { generateEmbedding, formatEmbeddingForDb } from './embeddings'
import {
  ENTITY_EXTRACTION_PROMPT,
  ENTITY_RESOLUTION_PROMPT,
  RELATION_EXTRACTION_PROMPT,
  CLAIM_VERIFICATION_PROMPT,
} from './prompts'
import type { NodeType, EdgeType } from '@/lib/supabase/types'

// --- Types ---

export interface ExtractedEntity {
  name: string
  type: NodeType
  aliases: string[]
  description: string
  properties: Record<string, unknown>
  confidence: number
}

export interface ResolvedEntity {
  entityName: string
  action: 'merge' | 'create'
  existingNodeId?: string
  reason: string
  newAliases: string[]
}

export interface ExtractedRelation {
  source: string
  target: string
  type: EdgeType
  evidence: string
  confidence: number
}

export interface VerificationResult {
  relationIndex: number
  verified: boolean
  issue?: string
  adjustedConfidence: number
  suggestion?: string
}

interface ExistingNode {
  id: string
  title: string
  node_type: string
  description: string | null
}

interface ExistingEdge {
  source_title: string
  target_title: string
  edge_type: string
}

export interface BuilderStepResult {
  entities: ExtractedEntity[]
  resolutions: ResolvedEntity[]
  relations: ExtractedRelation[]
  verifications: VerificationResult[]
  persistedNodes: number
  persistedEdges: number
}

// --- Helpers ---

function getOpenAI(): OpenAI {
  return new OpenAI()
}

function safeParse<T>(text: string, fallback: T): T {
  try {
    const jsonMatch = text.match(/```json\s*([\s\S]*?)```/)
    const raw = jsonMatch ? jsonMatch[1] : text
    const objectMatch = raw.match(/\{[\s\S]*\}/)
    if (!objectMatch) return fallback
    return JSON.parse(objectMatch[0].trim()) as T
  } catch {
    return fallback
  }
}

// --- Step 1: Entity Extraction ---

export async function extractEntities(chunkText: string): Promise<ExtractedEntity[]> {
  const openai = getOpenAI()
  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    temperature: 0.2,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: ENTITY_EXTRACTION_PROMPT },
      { role: 'user', content: `다음 텍스트에서 엔티티를 추출하세요:\n\n${chunkText}` },
    ],
  })

  const parsed = safeParse<{ entities: ExtractedEntity[] }>(
    response.choices[0].message.content ?? '',
    { entities: [] }
  )
  return parsed.entities.filter(e => e.name && e.type && e.description)
}

// --- Step 2: Entity Resolution ---

export async function resolveEntities(
  entities: ExtractedEntity[],
  existingNodes: ExistingNode[]
): Promise<ResolvedEntity[]> {
  if (entities.length === 0) return []
  if (existingNodes.length === 0) {
    return entities.map(e => ({
      entityName: e.name,
      action: 'create' as const,
      reason: '기존 노드 없음',
      newAliases: e.aliases,
    }))
  }

  const openai = getOpenAI()

  const existingList = existingNodes
    .slice(0, 50)
    .map(n => `- [${n.id}] ${n.title} (${n.node_type}): ${n.description ?? ''}`)
    .join('\n')

  const newList = entities
    .map(e => `- ${e.name} (${e.type}), 별칭: [${e.aliases.join(', ')}], 설명: ${e.description}`)
    .join('\n')

  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    temperature: 0.1,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: ENTITY_RESOLUTION_PROMPT },
      { role: 'user', content: `## 기존 노드\n${existingList}\n\n## 새 엔티티\n${newList}` },
    ],
  })

  const parsed = safeParse<{ resolutions: Array<{
    entity_name: string
    action: 'merge' | 'create'
    existing_node_id?: string
    reason: string
    new_aliases?: string[]
  }> }>(
    response.choices[0].message.content ?? '',
    { resolutions: [] }
  )

  return parsed.resolutions.map(r => ({
    entityName: r.entity_name,
    action: r.action,
    existingNodeId: r.existing_node_id,
    reason: r.reason,
    newAliases: r.new_aliases ?? [],
  }))
}

// --- Step 3: Relation Extraction ---

export async function extractRelations(
  entityNames: string[],
  chunkText: string,
  existingRelations: ExistingEdge[]
): Promise<ExtractedRelation[]> {
  if (entityNames.length < 2) return []

  const openai = getOpenAI()

  const existingList = existingRelations.length > 0
    ? existingRelations
        .slice(0, 30)
        .map(r => `  ${r.source_title} --[${r.edge_type}]--> ${r.target_title}`)
        .join('\n')
    : '  (없음)'

  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    temperature: 0.3,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: RELATION_EXTRACTION_PROMPT },
      {
        role: 'user',
        content: [
          `## 엔티티 목록\n${entityNames.map(n => `- ${n}`).join('\n')}`,
          `\n## 기존 관계\n${existingList}`,
          `\n## 텍스트\n${chunkText}`,
        ].join('\n'),
      },
    ],
  })

  const parsed = safeParse<{ relations: ExtractedRelation[] }>(
    response.choices[0].message.content ?? '',
    { relations: [] }
  )
  return parsed.relations.filter(r => r.source && r.target && r.type)
}

// --- Step 4: Claim Verification ---

export async function verifyClaims(
  newRelations: ExtractedRelation[],
  existingRelations: ExistingEdge[]
): Promise<VerificationResult[]> {
  if (newRelations.length === 0) return []

  const openai = getOpenAI()

  const newList = newRelations
    .map((r, i) => `  [${i}] ${r.source} --[${r.type}]--> ${r.target} (근거: ${r.evidence})`)
    .join('\n')

  const existingList = existingRelations.length > 0
    ? existingRelations
        .slice(0, 30)
        .map(r => `  ${r.source_title} --[${r.edge_type}]--> ${r.target_title}`)
        .join('\n')
    : '  (없음)'

  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    temperature: 0.1,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: CLAIM_VERIFICATION_PROMPT },
      { role: 'user', content: `## 새 관계\n${newList}\n\n## 기존 관계\n${existingList}` },
    ],
  })

  const parsed = safeParse<{ verifications: Array<{
    relation_index: number
    verified: boolean
    issue?: string
    adjusted_confidence: number
    suggestion?: string
  }> }>(
    response.choices[0].message.content ?? '',
    { verifications: [] }
  )

  return parsed.verifications.map(v => ({
    relationIndex: v.relation_index,
    verified: v.verified,
    issue: v.issue,
    adjustedConfidence: v.adjusted_confidence ?? 0.5,
    suggestion: v.suggestion,
  }))
}

// --- Persistence ---

export async function persistEntities(
  entities: ExtractedEntity[],
  resolutions: ResolvedEntity[],
  documentId: string
): Promise<Map<string, string>> {
  const supabase = await createServerSupabaseClient()
  const nameToId = new Map<string, string>()

  for (const entity of entities) {
    const resolution = resolutions.find(r => r.entityName === entity.name)

    if (resolution?.action === 'merge' && resolution.existingNodeId) {
      nameToId.set(entity.name, resolution.existingNodeId)

      // Add new aliases to existing node
      if (resolution.newAliases.length > 0) {
        const aliasRows = resolution.newAliases.map(alias => ({
          node_id: resolution.existingNodeId!,
          alias,
        }))
        await supabase.from('ontology_aliases').upsert(aliasRows, {
          onConflict: 'node_id,alias',
          ignoreDuplicates: true,
        })
      }
    } else {
      // Create new node with embedding
      const embeddingText = `${entity.name}: ${entity.description}`
      const embedding = await generateEmbedding(embeddingText)

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const insertData: Record<string, any> = {
        node_type: entity.type,
        title: entity.name,
        description: entity.description,
        metadata: { ...entity.properties, source_document: documentId },
        source: 'extracted',
        confidence: entity.confidence,
      }
      if (embedding) {
        insertData.embedding = formatEmbeddingForDb(embedding)
      }

      const { data: node } = await supabase
        .from('ontology_nodes')
        .insert(insertData)
        .select('id')
        .single()

      if (node) {
        nameToId.set(entity.name, node.id)

        // Store aliases (including the entity name itself)
        const allAliases = [entity.name, ...entity.aliases].filter(Boolean)
        if (allAliases.length > 0) {
          const aliasRows = allAliases.map(alias => ({
            node_id: node.id,
            alias,
          }))
          await supabase.from('ontology_aliases').upsert(aliasRows, {
            onConflict: 'node_id,alias',
            ignoreDuplicates: true,
          })
        }
      }
    }
  }

  return nameToId
}

export async function persistRelations(
  relations: ExtractedRelation[],
  verifications: VerificationResult[],
  nameToId: Map<string, string>
): Promise<number> {
  const supabase = await createServerSupabaseClient()
  let count = 0

  for (let i = 0; i < relations.length; i++) {
    const rel = relations[i]
    const verification = verifications.find(v => v.relationIndex === i)

    // Skip unverified relations
    if (verification && !verification.verified) continue

    const sourceId = nameToId.get(rel.source)
    const targetId = nameToId.get(rel.target)
    if (!sourceId || !targetId || sourceId === targetId) continue

    const { error } = await supabase.from('ontology_edges').upsert(
      {
        source_node_id: sourceId,
        target_node_id: targetId,
        edge_type: rel.type,
        label: rel.evidence.slice(0, 200),
        source: 'extracted',
        confidence: verification?.adjustedConfidence ?? rel.confidence,
        weight: verification?.adjustedConfidence ?? rel.confidence,
      },
      { onConflict: 'source_node_id,target_node_id,edge_type', ignoreDuplicates: true }
    )

    if (!error) count++
  }

  return count
}

// --- Fetch Helpers ---

export async function fetchExistingNodes(limit = 200): Promise<ExistingNode[]> {
  const supabase = await createServerSupabaseClient()
  const { data } = await supabase
    .from('ontology_nodes')
    .select('id, title, node_type, description')
    .limit(limit)
  return (data ?? []) as ExistingNode[]
}

export async function fetchExistingRelations(): Promise<ExistingEdge[]> {
  const supabase = await createServerSupabaseClient()

  const { data: edges } = await supabase
    .from('ontology_edges')
    .select('source_node_id, target_node_id, edge_type')
    .limit(500)

  if (!edges || edges.length === 0) return []

  const nodeIds = [...new Set(edges.flatMap(e => [e.source_node_id, e.target_node_id]))]
  const { data: nodes } = await supabase
    .from('ontology_nodes')
    .select('id, title')
    .in('id', nodeIds)

  const titleMap = new Map((nodes ?? []).map(n => [n.id, n.title]))

  return edges.map(e => ({
    source_title: titleMap.get(e.source_node_id) ?? '',
    target_title: titleMap.get(e.target_node_id) ?? '',
    edge_type: e.edge_type,
  }))
}
