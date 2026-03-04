import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const supabase = await createServerSupabaseClient()
  const searchParams = request.nextUrl.searchParams
  const nodeId = searchParams.get('nodeId')
  const depth = parseInt(searchParams.get('depth') ?? '2', 10)
  const edgeTypesParam = searchParams.get('edgeTypes')
  const edgeTypes = edgeTypesParam ? edgeTypesParam.split(',') : null

  if (!nodeId) {
    // 전체 그래프 반환 (데모용)
    const [nodesResult, edgesResult] = await Promise.all([
      supabase.from('ontology_nodes').select('*'),
      supabase.from('ontology_edges').select('*'),
    ])

    if (nodesResult.error || edgesResult.error) {
      return NextResponse.json(
        { success: false, error: nodesResult.error?.message ?? edgesResult.error?.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      data: {
        nodes: (nodesResult.data ?? []).map((n) => ({
          id: n.id,
          type: n.node_type,
          title: n.title,
          description: n.description,
          metadata: n.metadata,
          confidence: n.confidence,
          verified: n.verified,
        })),
        edges: (edgesResult.data ?? []).map((e) => ({
          id: e.id,
          source: e.source_node_id,
          target: e.target_node_id,
          type: e.edge_type,
          label: e.label,
          weight: e.weight,
          confidence: e.confidence,
        })),
      },
    })
  }

  // RPC로 이웃 노드 순회
  const { data: neighborNodes, error: rpcError } = await supabase
    .rpc('get_node_neighborhood', {
      p_node_id: nodeId,
      p_depth: depth,
      p_edge_types: edgeTypes,
    })

  if (rpcError) {
    return NextResponse.json(
      { success: false, error: rpcError.message },
      { status: 500 }
    )
  }

  // 이웃 노드들 간의 엣지도 가져오기
  const nodeIds = (neighborNodes ?? []).map((n: { node_id: string }) => n.node_id)

  const { data: edges, error: edgesError } = await supabase
    .from('ontology_edges')
    .select('*')
    .or(
      nodeIds.map((id: string) => `source_node_id.eq.${id}`).join(',')
    )
    .in('target_node_id', nodeIds)

  if (edgesError) {
    return NextResponse.json(
      { success: false, error: edgesError.message },
      { status: 500 }
    )
  }

  return NextResponse.json({
    success: true,
    data: {
      nodes: (neighborNodes ?? []).map((n: {
        node_id: string
        node_type: string
        title: string
        description: string | null
        metadata: Record<string, unknown>
        confidence: number
        verified: boolean
        depth: number
      }) => ({
        id: n.node_id,
        type: n.node_type,
        title: n.title,
        description: n.description,
        metadata: n.metadata,
        confidence: n.confidence,
        verified: n.verified,
        depth: n.depth,
      })),
      edges: (edges ?? []).map((e) => ({
        id: e.id,
        source: e.source_node_id,
        target: e.target_node_id,
        type: e.edge_type,
        label: e.label,
        weight: e.weight,
        confidence: e.confidence,
      })),
    },
  })
}
