import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import type { NodeType } from '@/lib/supabase/types'

export async function GET(request: NextRequest) {
  const supabase = await createServerSupabaseClient()
  const searchParams = request.nextUrl.searchParams
  const type = searchParams.get('type') as NodeType | null
  const search = searchParams.get('search')
  const limit = parseInt(searchParams.get('limit') ?? '50', 10)
  const page = parseInt(searchParams.get('page') ?? '1', 10)
  const offset = (page - 1) * limit

  let query = supabase
    .from('ontology_nodes')
    .select('*', { count: 'exact' })

  if (type) {
    query = query.eq('node_type', type)
  }

  if (search) {
    query = query.or(`title.ilike.%${search}%,description.ilike.%${search}%`)
  }

  const { data, error, count } = await query
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1)

  if (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    )
  }

  return NextResponse.json({
    success: true,
    data,
    meta: {
      total: count ?? 0,
      page,
      limit,
      hasNext: (count ?? 0) > offset + limit,
    },
  })
}

export async function POST(request: NextRequest) {
  const supabase = await createServerSupabaseClient()
  const body = await request.json()

  const { data, error } = await supabase
    .from('ontology_nodes')
    .insert({
      node_type: body.nodeType,
      title: body.title,
      description: body.description ?? null,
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
