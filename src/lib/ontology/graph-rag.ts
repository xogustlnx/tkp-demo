import OpenAI from 'openai'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { generateEmbedding, formatEmbeddingForDb } from './embeddings'
import { QUESTION_ANALYSIS_PROMPT } from './prompts'
import type { OntologyContext } from '@/lib/agents/types'
import type { NodeType, EdgeType } from '@/lib/supabase/types'

// --- Types ---

export interface QuestionAnalysis {
  entities: string[]
  intent: 'factual' | 'procedural' | 'causal' | 'comparison'
  requiredDepth: number
  keywords: string[]
  edgeTypesPriority: string[]
}

interface GraphNode {
  id: string
  type: string
  title: string
  description: string | null
  confidence: number
  verified: boolean
}

interface GraphEdge {
  id: string
  source: string
  target: string
  type: string
  label: string | null
  weight: number
  confidence: number
}

export interface SubgraphContext {
  nodes: GraphNode[]
  edges: GraphEdge[]
  paths: string[][]
}

// --- Step 1: Question Analysis ---

export async function analyzeQuestion(question: string): Promise<QuestionAnalysis> {
  try {
    const openai = new OpenAI()
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      temperature: 0.1,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: QUESTION_ANALYSIS_PROMPT },
        { role: 'user', content: question },
      ],
    })

    const parsed = JSON.parse(response.choices[0].message.content ?? '{}')
    return {
      entities: parsed.entities ?? [],
      intent: parsed.intent ?? 'factual',
      requiredDepth: Math.min(parsed.required_depth ?? 2, 3),
      keywords: parsed.keywords ?? [],
      edgeTypesPriority: parsed.edge_types_priority ?? [],
    }
  } catch {
    // Fallback: extract keywords from question
    return {
      entities: [],
      intent: 'factual',
      requiredDepth: 2,
      keywords: question.split(/\s+/).filter(w => w.length > 1),
      edgeTypesPriority: [],
    }
  }
}

// --- Step 2: Hybrid Search ---

async function searchByEmbedding(question: string, limit = 10): Promise<string[]> {
  const embedding = await generateEmbedding(question)
  if (!embedding) return []

  const supabase = await createServerSupabaseClient()
  const { data } = await supabase.rpc('search_nodes_by_embedding', {
    query_embedding: formatEmbeddingForDb(embedding),
    match_threshold: 0.4,
    match_count: limit,
  })

  return (data ?? []).map((n: { id: string }) => n.id)
}

async function searchByKeyword(keywords: string[], entities: string[]): Promise<string[]> {
  const supabase = await createServerSupabaseClient()
  const searchTerms = [...new Set([...entities, ...keywords])].slice(0, 10)
  const nodeIds: string[] = []

  for (const term of searchTerms) {
    if (!term.trim()) continue

    // Title/description match
    const { data: nodes } = await supabase
      .from('ontology_nodes')
      .select('id')
      .or(`title.ilike.%${term}%,description.ilike.%${term}%`)
      .limit(5)
    if (nodes) nodeIds.push(...nodes.map(n => n.id))

    // Alias match
    const { data: aliases } = await supabase
      .from('ontology_aliases')
      .select('node_id')
      .ilike('alias', `%${term}%`)
      .limit(5)
    if (aliases) nodeIds.push(...aliases.map(a => a.node_id))
  }

  return [...new Set(nodeIds)]
}

// --- Step 3: Graph Expansion (BFS) ---

async function expandGraph(
  seedNodeIds: string[],
  depth: number,
  edgeTypesPriority: string[]
): Promise<{ nodes: GraphNode[]; edges: GraphEdge[] }> {
  if (seedNodeIds.length === 0) {
    return { nodes: [], edges: [] }
  }

  const supabase = await createServerSupabaseClient()
  const visitedIds = new Set<string>(seedNodeIds)
  let currentFrontier = [...seedNodeIds]

  // BFS expansion
  for (let d = 0; d < depth && currentFrontier.length > 0; d++) {
    const { data: edges } = await supabase
      .from('ontology_edges')
      .select('id, source_node_id, target_node_id, edge_type')
      .or(
        `source_node_id.in.(${currentFrontier.join(',')}),target_node_id.in.(${currentFrontier.join(',')})`
      )

    const nextFrontier: string[] = []
    for (const edge of edges ?? []) {
      const neighborId =
        currentFrontier.includes(edge.source_node_id)
          ? edge.target_node_id
          : edge.source_node_id

      if (!visitedIds.has(neighborId)) {
        const isPriority = edgeTypesPriority.length === 0 || edgeTypesPriority.includes(edge.edge_type)
        if (isPriority || d === 0) {
          visitedIds.add(neighborId)
          nextFrontier.push(neighborId)
        }
      }
    }
    currentFrontier = nextFrontier
  }

  // Fetch full node data
  const allNodeIds = [...visitedIds]
  const { data: nodeData } = await supabase
    .from('ontology_nodes')
    .select('id, node_type, title, description, confidence, verified')
    .in('id', allNodeIds)

  const nodes: GraphNode[] = (nodeData ?? []).map(n => ({
    id: n.id,
    type: n.node_type,
    title: n.title,
    description: n.description,
    confidence: n.confidence,
    verified: n.verified,
  }))

  // Fetch all edges between discovered nodes
  const { data: allEdges } = await supabase
    .from('ontology_edges')
    .select('id, source_node_id, target_node_id, edge_type, label, weight, confidence')
    .or(
      `source_node_id.in.(${allNodeIds.join(',')}),target_node_id.in.(${allNodeIds.join(',')})`
    )

  const edges: GraphEdge[] = (allEdges ?? [])
    .filter(e => visitedIds.has(e.source_node_id) && visitedIds.has(e.target_node_id))
    .map(e => ({
      id: e.id,
      source: e.source_node_id,
      target: e.target_node_id,
      type: e.edge_type,
      label: e.label,
      weight: e.weight,
      confidence: e.confidence,
    }))

  return { nodes, edges }
}

// --- Step 4: Path Discovery ---

function discoverPaths(
  nodes: GraphNode[],
  edges: GraphEdge[],
  seedIds: string[],
  maxPaths = 10
): string[][] {
  const nodeMap = new Map(nodes.map(n => [n.id, n]))
  const adjacency = new Map<string, Array<{ nodeId: string; edgeType: string }>>()

  for (const edge of edges) {
    if (!adjacency.has(edge.source)) adjacency.set(edge.source, [])
    if (!adjacency.has(edge.target)) adjacency.set(edge.target, [])
    adjacency.get(edge.source)!.push({ nodeId: edge.target, edgeType: edge.type })
    adjacency.get(edge.target)!.push({ nodeId: edge.source, edgeType: edge.type })
  }

  const paths: string[][] = []

  // Find paths between seed nodes
  for (let i = 0; i < seedIds.length && paths.length < maxPaths; i++) {
    for (let j = i + 1; j < seedIds.length && paths.length < maxPaths; j++) {
      if (!nodeMap.has(seedIds[i]) || !nodeMap.has(seedIds[j])) continue
      const path = bfsPath(seedIds[i], seedIds[j], adjacency, nodeMap, 4)
      if (path) paths.push(path)
    }
  }

  // Add direct neighbor paths from seeds
  for (const seedId of seedIds) {
    if (paths.length >= maxPaths) break
    const neighbors = adjacency.get(seedId) ?? []
    for (const { nodeId, edgeType } of neighbors.slice(0, 3)) {
      const sourceNode = nodeMap.get(seedId)
      const targetNode = nodeMap.get(nodeId)
      if (sourceNode && targetNode) {
        paths.push([
          `${sourceNode.title} (${sourceNode.type})`,
          `--[${edgeType}]-->`,
          `${targetNode.title} (${targetNode.type})`,
        ])
      }
    }
  }

  return paths.slice(0, maxPaths)
}

function bfsPath(
  startId: string,
  endId: string,
  adjacency: Map<string, Array<{ nodeId: string; edgeType: string }>>,
  nodeMap: Map<string, GraphNode>,
  maxDepth: number
): string[] | null {
  const visited = new Set<string>([startId])
  const startNode = nodeMap.get(startId)
  if (!startNode) return null

  const queue: Array<{ id: string; path: string[] }> = [
    { id: startId, path: [`${startNode.title} (${startNode.type})`] },
  ]

  while (queue.length > 0) {
    const current = queue.shift()!
    if (current.path.length > maxDepth * 2) continue

    for (const { nodeId, edgeType } of adjacency.get(current.id) ?? []) {
      if (visited.has(nodeId)) continue
      visited.add(nodeId)

      const node = nodeMap.get(nodeId)
      if (!node) continue

      const newPath = [
        ...current.path,
        `--[${edgeType}]-->`,
        `${node.title} (${node.type})`,
      ]

      if (nodeId === endId) return newPath
      queue.push({ id: nodeId, path: newPath })
    }
  }

  return null
}

// --- Serialization (Path-based Narrative) ---

export function serializeSubgraph(context: SubgraphContext): string {
  const { nodes, edges, paths } = context

  if (nodes.length === 0) {
    return '관련 온톨로지 데이터가 없습니다.'
  }

  const sections: string[] = []

  // Path-based narrative
  if (paths.length > 0) {
    sections.push('## 지식 경로')
    for (const path of paths) {
      sections.push(path.join(' '))
    }
  }

  // Nodes by type
  sections.push('\n## 관련 지식 노드')
  const byType = new Map<string, GraphNode[]>()
  for (const node of nodes) {
    if (!byType.has(node.type)) byType.set(node.type, [])
    byType.get(node.type)!.push(node)
  }

  const typeLabels: Record<string, string> = {
    concept: '개념',
    procedure: '절차',
    incident: '사고',
    expert: '전문가',
    document: '문서',
  }

  for (const [type, typeNodes] of byType) {
    sections.push(`\n### ${typeLabels[type] ?? type}`)
    for (const node of typeNodes) {
      const conf = node.verified ? '검증됨' : `신뢰도 ${Math.round(node.confidence * 100)}%`
      sections.push(`- **${node.title}** [${node.id}] (${conf}): ${node.description ?? '설명 없음'}`)
    }
  }

  // Relation summary
  if (edges.length > 0) {
    sections.push('\n## 관계')
    const nodeMap = new Map(nodes.map(n => [n.id, n.title]))
    for (const edge of edges) {
      const src = nodeMap.get(edge.source) ?? '?'
      const tgt = nodeMap.get(edge.target) ?? '?'
      sections.push(`- ${src} --[${edge.type}]--> ${tgt}${edge.label ? ` (${edge.label})` : ''}`)
    }
  }

  return sections.join('\n')
}

// --- Main Retrieval Pipeline ---

export async function retrieveContext(
  question: string,
  analysis: QuestionAnalysis
): Promise<SubgraphContext> {
  // Hybrid search: embedding + keyword (parallel)
  const [embeddingResults, keywordResults] = await Promise.all([
    searchByEmbedding(question, 8),
    searchByKeyword(analysis.keywords, analysis.entities),
  ])

  const seedIds = [...new Set([...embeddingResults, ...keywordResults])]

  if (seedIds.length === 0) {
    // Fallback: return top nodes by confidence
    const supabase = await createServerSupabaseClient()
    const { data } = await supabase
      .from('ontology_nodes')
      .select('id, node_type, title, description, confidence, verified')
      .order('confidence', { ascending: false })
      .limit(20)

    return {
      nodes: (data ?? []).map(n => ({
        id: n.id,
        type: n.node_type,
        title: n.title,
        description: n.description,
        confidence: n.confidence,
        verified: n.verified,
      })),
      edges: [],
      paths: [],
    }
  }

  // Graph expansion via BFS
  const { nodes, edges } = await expandGraph(
    seedIds,
    analysis.requiredDepth,
    analysis.edgeTypesPriority
  )

  // Path discovery
  const paths = discoverPaths(nodes, edges, seedIds)

  return { nodes, edges, paths }
}

// --- Convert to OntologyContext (for orchestrator compatibility) ---

export function toOntologyContext(subgraph: SubgraphContext): OntologyContext {
  return {
    nodes: subgraph.nodes.map(n => ({
      id: n.id,
      type: n.type as NodeType,
      title: n.title,
      description: n.description,
    })),
    edges: subgraph.edges.map(e => ({
      source: e.source,
      target: e.target,
      type: e.type as EdgeType,
      label: e.label,
    })),
  }
}
