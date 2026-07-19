import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data } = await supabase
    .from('user_settings')
    .select('gemini_api_key, openai_api_key')
    .eq('user_id', user.id)
    .single()

  const geminiKey = data?.gemini_api_key
  const openaiKey = data?.openai_api_key
  return NextResponse.json({
    hasKey: !!geminiKey,
    geminiMaskedKey: geminiKey ? `AIza...${geminiKey.slice(-4)}` : null,
    openaiMaskedKey: openaiKey ? `sk-...${openaiKey.slice(-4)}` : null,
  })
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()

  if ('geminiApiKey' in body) {
    const key = body.geminiApiKey
    if (key !== '' && !key.startsWith('AIza')) {
      return NextResponse.json({ error: '有効なGemini APIキーを入力してください（AIza で始まる形式）' }, { status: 400 })
    }
    await supabase
      .from('user_settings')
      .upsert({ user_id: user.id, gemini_api_key: key || null, updated_at: new Date().toISOString() })
    return NextResponse.json({ ok: true })
  }

  if ('openaiApiKey' in body) {
    const key = body.openaiApiKey
    if (key !== '' && !key.startsWith('sk-')) {
      return NextResponse.json({ error: '有効なOpenAI APIキーを入力してください（sk- で始まる形式）' }, { status: 400 })
    }
    await supabase
      .from('user_settings')
      .upsert({ user_id: user.id, openai_api_key: key || null, updated_at: new Date().toISOString() })
    return NextResponse.json({ ok: true })
  }

  // 後方互換：旧形式 { apiKey }
  if ('apiKey' in body) {
    const key = body.apiKey
    await supabase
      .from('user_settings')
      .upsert({ user_id: user.id, gemini_api_key: key || null, updated_at: new Date().toISOString() })
    return NextResponse.json({ ok: true })
  }

  return NextResponse.json({ error: '不正なリクエスト' }, { status: 400 })
}
