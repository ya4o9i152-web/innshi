import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import {
  gradeExercise,
  generateInterviewQuestions,
  generateFollowUpQuestion,
  generateSimilarQuestion,
  analyzeWeakAreas,
  generateStudySchedule,
  chatAboutExercise,
  compareProposalVersions,
  extractProposalFromImage,
  GeminiOverloadedError,
} from '@/lib/claude'

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const [{ data: { user } }, body] = await Promise.all([
    supabase.auth.getUser(),
    request.json(),
  ])
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: settings } = await supabase
    .from('user_settings')
    .select('gemini_api_key, openai_api_key')
    .eq('user_id', user.id)
    .single()
  const apiKey = settings?.gemini_api_key || undefined
  const openaiApiKey = settings?.openai_api_key || undefined
  const { action, forceProvider } = body

  try {
    switch (action) {
      case 'grade': {
        const feedback = await gradeExercise({ ...body, apiKey, openaiApiKey, forceProvider })
        return NextResponse.json(feedback)
      }
      case 'interview_questions': {
        const questions = await generateInterviewQuestions(body.proposalContent, apiKey, body.count, openaiApiKey, forceProvider)
        return NextResponse.json({ questions })
      }
      case 'follow_up': {
        const result = await generateFollowUpQuestion({ ...body, apiKey, openaiApiKey, forceProvider })
        return NextResponse.json(result)
      }
      case 'similar_question': {
        const result = await generateSimilarQuestion({ ...body, apiKey, openaiApiKey, forceProvider })
        return NextResponse.json(result)
      }
      case 'analyze_weak': {
        const analysis = await analyzeWeakAreas({ ...body, apiKey, openaiApiKey, forceProvider })
        return NextResponse.json({ analysis })
      }
      case 'study_schedule': {
        const schedule = await generateStudySchedule({ ...body, apiKey, openaiApiKey, forceProvider })
        return NextResponse.json({ schedule })
      }
      case 'chat': {
        const reply = await chatAboutExercise({ ...body, apiKey, openaiApiKey, forceProvider })
        return NextResponse.json({ reply })
      }
      case 'compare_proposals': {
        const result = await compareProposalVersions({ ...body, apiKey, openaiApiKey, forceProvider })
        return NextResponse.json({ result })
      }
      case 'extract_proposal_image': {
        const text = await extractProposalFromImage(body.imageBase64, apiKey, openaiApiKey, forceProvider)
        return NextResponse.json({ text })
      }
      default:
        return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
    }
  } catch (error) {
    console.error('Claude API error:', error)
    if (error instanceof GeminiOverloadedError && forceProvider !== 'openai') {
      return NextResponse.json(
        { error: 'Gemini AIが混雑しています。OpenAIに切り替えて続行しますか？', fallbackAvailable: true },
        { status: 503 }
      )
    }
    const message = String(error)
    if (message.includes('insufficient_quota') || message.includes('insufficient quota')) {
      return NextResponse.json({ error: 'OpenAI APIのクレジットが不足しています。platform.openai.com の Billing でクレジットを購入してください。' }, { status: 429 })
    }
    if (message.includes('503') || message.includes('Service Unavailable') || message.includes('high demand')) {
      return NextResponse.json({ error: 'AIサーバーが混雑しています。しばらく待ってから再試行してください。' }, { status: 503 })
    }
    if (message.includes('429') || message.includes('quota') || message.includes('Too Many Requests') || message.includes('RESOURCE_EXHAUSTED')) {
      if (forceProvider !== 'openai') {
        return NextResponse.json(
          { error: 'Gemini AIの利用枠上限に達しました。OpenAIに切り替えて続行しますか？', fallbackAvailable: true },
          { status: 429 }
        )
      }
      return NextResponse.json({ error: 'APIの利用制限に達しました。1〜2分待ってから再試行してください。' }, { status: 429 })
    }
    if (message.includes('RECITATION')) {
      return NextResponse.json({ error: '画像内のテキストが著作権コンテンツと判定されたため処理できませんでした。問題文をテキストで入力してから再試行してください。' }, { status: 422 })
    }
    if (message.includes('SAFETY')) {
      return NextResponse.json({ error: 'AIの安全フィルターにより処理がブロックされました。内容を確認して再試行してください。' }, { status: 422 })
    }
    return NextResponse.json({ error: 'AI処理に失敗しました' }, { status: 500 })
  }
}
