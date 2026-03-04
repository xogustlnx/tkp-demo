import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'

export async function GET() {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from('documents')
    .select('*')
    .order('created_at', { ascending: false })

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
  const formData = await request.formData()
  const file = formData.get('file') as File | null

  if (!file) {
    return NextResponse.json(
      { success: false, error: '파일이 필요합니다.' },
      { status: 400 }
    )
  }

  const fileExt = file.name.split('.').pop()?.toLowerCase() ?? ''
  const allowedTypes = ['pdf', 'docx', 'xlsx', 'txt']
  if (!allowedTypes.includes(fileExt)) {
    return NextResponse.json(
      { success: false, error: `지원하지 않는 파일 형식입니다. (${allowedTypes.join(', ')})` },
      { status: 400 }
    )
  }

  const storagePath = `documents/${Date.now()}_${file.name}`

  const { error: uploadError } = await supabase.storage
    .from('documents')
    .upload(storagePath, file)

  if (uploadError) {
    return NextResponse.json(
      { success: false, error: uploadError.message },
      { status: 500 }
    )
  }

  const { data, error } = await supabase
    .from('documents')
    .insert({
      title: file.name.replace(/\.[^.]+$/, ''),
      file_name: file.name,
      file_type: fileExt,
      file_size: file.size,
      storage_path: storagePath,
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
