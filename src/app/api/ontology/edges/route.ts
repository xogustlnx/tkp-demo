import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const supabase = await createServerSupabaseClient()
  const searchParams = request.nextUrl.searchParams
  const nodeId = searchParams.get('nodeId')
  const edgeType = searchParams.get('type')

  let query = supabase
    .from('ontology_edges')
    .select('*')

  if (nodeId) {
    query = query.or(`source_node_id.eq.${nodeId},target_node_id.eq.${nodeId}`)
  }

  if (edgeType) {
    query = query.eq('edge_type', edgeType)
  }

  const { data, error } = await query.order('created_at', { ascending: false })

  if (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    )
  }

  return NextResponse.json({ success: true, data })
}

export async function POST(request: NextRequest) {
  const supabase = await createServerSupabaseClient()
  const body = await request.json()

  const { data, error } = await supabase
    .from('ontology_edges')
    .insert({
      source_node_id: body.sourceNodeId,
      target_node_id: body.targetNodeId,
      edge_type: body.edgeType,
      label: body.label ?? null,
      weight: body.weight ?? 1.0,
      metadata: body.metadata ?? {},
      source: body.source ?? 'manual',
      confidence: body.confidence ?? 1.0,
    })
    .select()
    .single()

  if (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    )
  }

  return NextResponse.json({ success: true, data })
}
