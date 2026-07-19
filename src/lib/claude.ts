import { GoogleGenerativeAI, Part } from '@google/generative-ai'
import OpenAI from 'openai'
import { NursingCategory, NURSING_CATEGORY_LABELS, SubjectType, ClaudeFeedback, QuestionFeedback } from '@/types'

const MODEL = 'gemini-2.5-flash'

function getClient(apiKey?: string) {
  return new GoogleGenerativeAI(apiKey || process.env.GEMINI_API_KEY || '')
}

const REFUSAL_PATTERNS = [
  '申し訳ありません', 'できません', 'お手伝いできません', '読み取ることはできません',
  'I cannot', "I'm sorry", "I'm unable", 'I apologize', 'unable to',
]
function isRefusal(text: string): boolean {
  return REFUSAL_PATTERNS.some(p => text.includes(p))
}

function extractJson(text: string): string {
  const stripped = text.trim().replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim()
  const start = stripped.indexOf('{')
  const end = stripped.lastIndexOf('}')
  return start !== -1 && end !== -1 ? stripped.slice(start, end + 1) : stripped
}

function toArray<T>(v: unknown): T[] {
  return Array.isArray(v) ? v : v && typeof v === 'object' ? Object.values(v as object) as T[] : []
}

function getSubjectContext(subject: SubjectType, nursingCategory?: NursingCategory): string {
  return subject === 'english'
    ? '医療・看護系の英語（長文読解・和訳）'
    : subject === 'nursing'
    ? `精神看護学（カテゴリ: ${nursingCategory ? NURSING_CATEGORY_LABELS[nursingCategory] : '未指定'}）`
    : '大学院入試の面接・記述'
}

function pushImageParts(parts: Part[], images: string[], label: string) {
  if (!images || images.length === 0) return
  parts.push({ text: images.length > 1 ? `${label}以下の${images.length}枚の画像を1枚目から順に読んでください。` : label })
  images.forEach(data => parts.push({ inlineData: { mimeType: 'image/jpeg', data } }))
}

function getModel(apiKey?: string, systemInstruction?: string) {
  return getClient(apiKey).getGenerativeModel({ model: MODEL, systemInstruction })
}

async function withRetry<T>(fn: () => Promise<T>, retries = 2): Promise<T> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn()
    } catch (e) {
      const msg = String(e)
      const isRateLimit = msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('Too Many Requests')
      if (isRateLimit && attempt < retries) {
        await new Promise(r => setTimeout(r, (attempt + 1) * 2000))
        continue
      }
      throw e
    }
  }
  throw new Error('unreachable')
}

export class GeminiOverloadedError extends Error {}

function isOverloadError(e: unknown): boolean {
  const msg = String(e)
  return msg.includes('503') || msg.includes('Service Unavailable') || msg.includes('high demand')
}

type ChatTurn = { role: 'user' | 'model'; text: string }

function partsToOpenAIContent(parts: Part[]): OpenAI.Chat.ChatCompletionContentPart[] {
  return parts.map(p => {
    if ('inlineData' in p && p.inlineData) {
      return {
        type: 'image_url' as const,
        image_url: { url: `data:${p.inlineData.mimeType};base64,${p.inlineData.data}`, detail: 'high' as const },
      }
    }
    return { type: 'text' as const, text: 'text' in p ? p.text ?? '' : '' }
  })
}

/**
 * Gemini呼び出しの共通ラッパー。forceProvider: 'openai' 指定時はOpenAI(gpt-5.5)で同内容を実行する
 * （Geminiが混雑(503)している場合のユーザー承認済みフォールバック用）。
 */
async function generateText(opts: {
  systemInstruction: string
  content: string | Part[] | ChatTurn[]
  apiKey?: string
  openaiApiKey?: string
  forceProvider?: 'openai'
}): Promise<{ text: string; finishReason?: string }> {
  const { systemInstruction, content, apiKey, openaiApiKey, forceProvider } = opts

  if (forceProvider !== 'openai') {
    try {
      if (Array.isArray(content) && content.length > 0 && 'role' in content[0]) {
        const turns = content as ChatTurn[]
        const chat = getModel(apiKey, systemInstruction).startChat({
          history: turns.slice(0, -1).map(t => ({ role: t.role, parts: [{ text: t.text }] })),
        })
        const last = turns[turns.length - 1]
        const result = await chat.sendMessage(last?.text ?? '')
        return { text: result.response.text() }
      }
      const result = await getModel(apiKey, systemInstruction).generateContent(content as string | Part[])
      return { text: result.response.text(), finishReason: result.response.candidates?.[0]?.finishReason }
    } catch (e) {
      if (isOverloadError(e)) throw new GeminiOverloadedError(String(e))
      throw e
    }
  }

  const client = new OpenAI({ apiKey: openaiApiKey || process.env.OPENAI_API_KEY || '' })
  const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [{ role: 'system', content: systemInstruction }]
  if (typeof content === 'string') {
    messages.push({ role: 'user', content })
  } else if (content.length > 0 && 'role' in content[0]) {
    (content as ChatTurn[]).forEach(t => messages.push({ role: t.role === 'model' ? 'assistant' : 'user', content: t.text }))
  } else {
    messages.push({ role: 'user', content: partsToOpenAIContent(content as Part[]) })
  }

  const res = await client.chat.completions.create({ model: 'gpt-5.5', max_completion_tokens: 4000, messages })
  return { text: res.choices[0]?.message?.content?.trim() ?? '' }
}

async function transcribeImages(params: {
  questionImageBase64s?: string[]
  answerImageBase64s?: string[]
  openaiApiKey?: string
  subject?: SubjectType
}): Promise<{ question_summary: string; passage_transcript: string; questions_transcript: string; answer_transcript: string; ocr_warning?: string }> {
  const { questionImageBase64s, answerImageBase64s, openaiApiKey, subject } = params
  const client = new OpenAI({ apiKey: openaiApiKey || process.env.OPENAI_API_KEY || '' })

  const buildImageContents = (base64s: string[]): OpenAI.Chat.ChatCompletionContentPartImage[] =>
    base64s.map(data => ({
      type: 'image_url' as const,
      image_url: { url: `data:image/jpeg;base64,${data}`, detail: 'high' as const },
    }))

  let passage_transcript = ''
  let questions_transcript = ''
  let question_summary = ''
  let answer_transcript = ''
  let ocr_warning: string | undefined

  if (questionImageBase64s && questionImageBase64s.length > 0) {
    const res = await client.chat.completions.create({
      model: 'gpt-5.5',
      max_completion_tokens: 4000,
      messages: [{
        role: 'user',
        content: [
          {
            type: 'text',
            text: subject === 'nursing'
              ? `この看護学試験問題の画像（複数ページある場合は全ページ）を学習用に分析してください。

【問題の構造】
- 患者情報・状況説明などの事例文が記載され、その後に設問（問1、問2…など）が続きます。
- 複数の問題がある場合は問題番号（問題1、問題2など）で区切りを識別してください。
- 画像に記載されているすべてのテキストを忠実に書き起こしてください。

以下のJSON形式のみを返してください（前置き・説明文は不要）：
{
  "problems": [
    {
      "number": "画像に記載されている問題番号をそのまま使用（例：大問1、大問5、問題3など）",
      "passage": "事例文・問題文の内容をすべて書き起こしてください",
      "questions": [
        {
          "number": "問1",
          "text": "設問文（できる限り原文に近い表現で）",
          "underlined_text": ""
        }
      ]
    }
  ],
  "summary": "全体を1文で要約"
}`
              : `この英語試験問題の画像（複数ページある場合は全ページ）を学習用に分析してください。

【問題の構造】
- 「問題１」「問題1」「問１」などのラベルで問題が始まり、英文パッセージ（本文）が続き、その後に設問（(1)(2)…または問1問2…）が続きます。
- 複数の問題がある場合は問題番号で区切りを識別し、ページをまたいでも同じ問題はまとめてください。
- 設問に下線部（アンダーライン）の和訳・説明を求める問いがある場合、パッセージ中で実際に下線が引かれている英文を正確に抽出してください。

以下のJSON形式のみを返してください（前置き・説明文は不要）：
{
  "problems": [
    {
      "number": "問題1",
      "passage": "英文パッセージの内容（学習のために再現してください）",
      "questions": [
        {
          "number": "(1)",
          "text": "設問文（できる限り原文に近い表現で）",
          "underlined_text": "この設問が下線部の和訳・説明を求める場合、パッセージ中で下線が引かれている該当英文をそのまま抽出。それ以外の設問は空文字"
        }
      ]
    }
  ],
  "summary": "全体を1文で要約"
}`,
          },
          ...buildImageContents(questionImageBase64s),
        ],
      }],
    })
    try {
      const refusal = res.choices[0]?.message?.refusal
      const raw = res.choices[0]?.message?.content?.trim() ?? ''

      if (refusal) {
        ocr_warning = '著作権の問題で問題文の文字起こしができませんでした。解答の内容のみをもとに添削しています。'
      } else if (!raw) {
        ocr_warning = '問題画像の読み取りに失敗しました。解答の内容のみをもとに添削しています。'
      } else if (isRefusal(raw)) {
        ocr_warning = '著作権の問題で問題文の文字起こしができませんでした。解答の内容のみをもとに添削しています。'
      } else {
        const json = JSON.parse(extractJson(raw))
        type OcrQuestion = { number: string; text: string; underlined_text?: string }
        type OcrProblem = { number: string; passage: string; questions: OcrQuestion[] | string }
        const problems: OcrProblem[] = json.problems ?? []

        function formatQuestions(qs: OcrQuestion[] | string): string {
          if (typeof qs === 'string') return qs
          return qs.map(q => {
            let line = `${q.number} ${q.text}`
            if (q.underlined_text) line += `\n  [下線部]: ${q.underlined_text}`
            return line
          }).join('\n')
        }

        if (problems.length === 1) {
          const p = problems[0]
          const passageContent = isRefusal(p.passage ?? '') ? '' : (p.passage ?? '')
          passage_transcript = passageContent ? `【${p.number}】\n${passageContent}` : ''
          const formatted = formatQuestions(p.questions ?? '')
          const questionsContent = isRefusal(formatted) ? '' : formatted
          questions_transcript = questionsContent ? `【${p.number}】\n${questionsContent}` : ''
        } else if (problems.length > 1) {
          passage_transcript = problems
            .filter(p => !isRefusal(p.passage ?? ''))
            .map(p => `【${p.number}】\n${p.passage}`)
            .join('\n\n')
          questions_transcript = problems
            .filter(p => !isRefusal(formatQuestions(p.questions ?? '')))
            .map(p => `【${p.number}】\n${formatQuestions(p.questions)}`)
            .join('\n\n')
        }
        question_summary = json.summary ?? ''
        console.log('[OCR] questions_transcript:', questions_transcript)
      }
    } catch (parseErr) {
      const raw = res.choices[0]?.message?.content?.trim() ?? ''
      console.log('[OCR] parse failed. raw response:', raw.slice(0, 500))
      console.log('[OCR] parse error:', parseErr)
      if (isRefusal(raw)) {
        ocr_warning = '著作権の問題で問題文の文字起こしができませんでした。解答の内容のみをもとに添削しています。'
      } else {
        ocr_warning = '問題画像の読み取りに失敗しました。解答の内容のみをもとに添削しています。'
        passage_transcript = raw
        question_summary = raw.slice(0, 100)
      }
    }
  }

  if (answerImageBase64s && answerImageBase64s.length > 0) {
    const res = await client.chat.completions.create({
      model: 'gpt-5.5',
      max_completion_tokens: 2000,
      messages: [{
        role: 'user',
        content: [
          { type: 'text', text: 'この手書き解答画像の内容を全文テキストに書き起こしてください。読み取れない文字は推測して補完してください。書き起こしたテキストのみ返し、前置きや説明は不要です。' },
          ...buildImageContents(answerImageBase64s),
        ],
      }],
    })
    answer_transcript = res.choices[0]?.message?.content?.trim() ?? ''
  }

  return { question_summary, passage_transcript, questions_transcript, answer_transcript, ocr_warning }
}

export async function gradeExercise(params: {
  subject: SubjectType
  nursingCategory?: NursingCategory
  questionText?: string
  questionImageBase64s?: string[]
  answerText?: string
  answerImageBase64s?: string[]
  imageGroups?: { label: string, questionImages: string[], questionText?: string, answerImages: string[], answerText?: string }[]
  apiKey?: string
  openaiApiKey?: string
  forceProvider?: 'openai'
}): Promise<ClaudeFeedback> {
  const { subject, nursingCategory, questionText, questionImageBase64s, answerText, answerImageBase64s, imageGroups, apiKey, openaiApiKey, forceProvider } = params

  // 大問ごとに分割OCR（imageGroupsが指定された場合）
  let ocrSummary = ''
  let ocrPassage = ''
  let ocrQuestions = ''
  let ocrTranscript = ''
  let transcribeWarning: string | undefined

  if (imageGroups && imageGroups.length > 0) {
    const groupResults = await Promise.allSettled(
      imageGroups.map(async g => {
        const hasImages = g.questionImages.length > 0 || g.answerImages.length > 0
        if (hasImages) {
          const r = await transcribeImages({ questionImageBase64s: g.questionImages, answerImageBase64s: g.answerImages, openaiApiKey, subject })
          return {
            label: g.label,
            passage: r.passage_transcript || g.questionText || '',
            questions: r.questions_transcript || '',
            answer: r.answer_transcript || g.answerText || '',
            ocr_warning: r.ocr_warning,
            question_summary: r.question_summary,
          }
        }
        return {
          label: g.label,
          passage: g.questionText || '',
          questions: '',
          answer: g.answerText || '',
          ocr_warning: undefined,
          question_summary: '',
        }
      })
    )

    const passageParts: string[] = []
    const questionsParts: string[] = []
    const answerParts: string[] = []
    const warnings: string[] = []

    groupResults.forEach(r => {
      if (r.status === 'fulfilled') {
        const { label, passage, questions, answer, ocr_warning, question_summary } = r.value
        // passage/questions はOCRが付けた大問ラベルをそのまま使う（二重ラップ防止）
        // テキスト直接入力の場合はラベルがないためアプリ連番でラップ
        if (passage) passageParts.push(passage.includes('【') ? passage : `【${label}】\n${passage}`)
        if (questions) questionsParts.push(questions.includes('【') ? questions : `【${label}】\n${questions}`)
        if (answer) answerParts.push(`【${label}】\n${answer}`)
        if (ocr_warning) warnings.push(`${label}: ${ocr_warning}`)
        if (!ocrSummary && question_summary) ocrSummary = question_summary
      } else {
        warnings.push('一部の大問の読み取りに失敗しました')
      }
    })

    ocrPassage = passageParts.join('\n\n')
    ocrQuestions = questionsParts.join('\n\n')
    ocrTranscript = answerParts.join('\n\n')
    if (warnings.length > 0) transcribeWarning = warnings.join('／')
  } else {
    // 従来の単一配列フロー（看護ページ互換）
    const hasImages = (questionImageBase64s?.length ?? 0) > 0 || (answerImageBase64s?.length ?? 0) > 0
    const res = hasImages
      ? await transcribeImages({ questionImageBase64s, answerImageBase64s, openaiApiKey, subject })
      : { question_summary: '', passage_transcript: '', questions_transcript: '', answer_transcript: '', ocr_warning: undefined }
    ocrSummary = res.question_summary
    ocrPassage = res.passage_transcript
    ocrQuestions = res.questions_transcript
    ocrTranscript = res.answer_transcript
    transcribeWarning = res.ocr_warning
  }

  // Geminiへ渡すテキストを組み立て（画像は渡さない）
  const questionParts: string[] = []
  if (questionText) questionParts.push(questionText)
  if (ocrPassage) questionParts.push(`【問題文】\n${ocrPassage}`)
  if (ocrQuestions) questionParts.push(`【設問】\n${ocrQuestions}`)
  const fullQuestionText = questionParts.join('\n\n')

  const answerParts: string[] = []
  if (answerText) answerParts.push(answerText)
  if (ocrTranscript) answerParts.push(`[手書き解答（OCR）]:\n${ocrTranscript}`)
  const fullAnswerText = answerParts.join('\n')

  const systemInstruction = `あなたは精神科専門看護師の大学院入試を指導する専門家です。
受験科目「${getSubjectContext(subject, nursingCategory)}」の解答を添削してください。

【重要】解答に「【問題Ⅰ】」「【問題Ⅱ】」「1）」「2）」などの複数小問のパターンがある場合は、小問ごとに採点してください。単問の場合はquestionsを空配列にしてください。

以下のJSON形式で返答してください：
{
  "score": 7,
  "feedback_good": "全体的な良い点（具体的に）",
  "feedback_improve": "全体的な改善点（具体的に）",
  "model_answer": "",
  "weak_tags": ["苦手タグ1", "苦手タグ2"],
  "flashcards": [
    {"term": "用語", "definition": "定義・説明"}
  ],
  "questions": [
    {
      "number": "問題Ⅰ-1",
      "question": "この小問の設問文をできる限り原文に近い表現で記入",
      "underlined_text": "設問が「下線部N）を和訳せよ」など下線部の和訳・説明を求める場合は必須。問題文中に[下線部]として示された英文、またはパッセージ中で該当する下線部分の英文テキストを抽出して記入。下線部番号（1）2）など）が設問に示されている場合は、パッセージ中の対応する箇所の英文を必ず特定して記入すること。それ以外の設問は空文字",
      "user_answer": "（解答テキストから該当小問の回答を抜き出す）",
      "model_answer": "模範解答（詳細で専門的な内容）",
      "feedback_good": "この小問の良い点",
      "feedback_improve": "この小問の改善点",
      "score": 8
    }
  ]
}

weak_tagsは最大5個、scoreは1〜10の整数、flashcardsは重要な専門用語を最大5個抽出してください。
必ずJSONのみを返し、余分なテキストは含めないでください。`

  const parts: Part[] = []
  if (fullQuestionText) parts.push({ text: `【問題】\n${fullQuestionText}` })
  if (fullAnswerText) parts.push({ text: `\n【解答】\n${fullAnswerText}` })

  const { text: geminiRaw, finishReason } = await generateText({ systemInstruction, content: parts, apiKey, openaiApiKey, forceProvider })
  if (finishReason === 'RECITATION') {
    return {
      model_answer: '', feedback_good: '', feedback_improve: '', weak_tags: [], score: 0, flashcards: [], questions: [],
      ocr_warning: '著作権コンテンツと判定されたため、問題文の文字起こしと添削ができませんでした。問題文をテキストで直接入力してから再試行してください。',
    }
  }
  if (finishReason === 'SAFETY') {
    return {
      model_answer: '', feedback_good: '', feedback_improve: '', weak_tags: [], score: 0, flashcards: [], questions: [],
      ocr_warning: 'AIの安全フィルターにより添削がブロックされました。内容を確認して再試行してください。',
    }
  }
  console.log('[Gemini] raw response (first 500):', geminiRaw.slice(0, 500))
  const parsed = JSON.parse(extractJson(geminiRaw)) as ClaudeFeedback
  return {
    model_answer: parsed.model_answer ?? '',
    feedback_good: parsed.feedback_good ?? '',
    feedback_improve: parsed.feedback_improve ?? '',
    weak_tags: toArray<string>(parsed.weak_tags),
    score: parsed.score ?? 0,
    flashcards: toArray(parsed.flashcards),
    questions: toArray<QuestionFeedback>(parsed.questions).map(q => ({
      number: q.number ?? '',
      question: q.question ?? '',
      underlined_text: q.underlined_text ?? '',
      user_answer: q.user_answer ?? '',
      model_answer: q.model_answer ?? '',
      feedback_good: q.feedback_good ?? '',
      feedback_improve: q.feedback_improve ?? '',
      score: q.score ?? 0,
    })),
    question_summary: ocrSummary,
    answer_transcript: ocrTranscript,
    passage_transcript: ocrPassage,
    questions_transcript: ocrQuestions,
    ocr_warning: transcribeWarning,
  }
}

export async function extractProposalFromImage(imageBase64: string, apiKey?: string, openaiApiKey?: string, forceProvider?: 'openai'): Promise<string> {
  const { text } = await generateText({
    systemInstruction: '文書の文字起こし専門家として、画像から研究計画書のテキストを正確に抽出してください。見出しや段落構造を保持し、読みやすいテキストとして出力してください。',
    content: [
      { inlineData: { mimeType: 'image/jpeg', data: imageBase64 } },
      { text: '画像内の研究計画書のテキストをすべて抽出してください。' },
    ],
    apiKey, openaiApiKey, forceProvider,
  })
  return text
}

export async function generateInterviewQuestions(proposalContent: string, apiKey?: string, count = 10, openaiApiKey?: string, forceProvider?: 'openai'): Promise<string[]> {
  const { text } = await withRetry(() => generateText({
    systemInstruction: `あなたは大学院入試の面接官です。研究計画書をもとに、精神科専門看護師の大学院入試で問われそうな面接質問を${count}個生成してください。
JSON配列形式で返してください：["質問1", "質問2", ...]
余分なテキストは含めないでください。`,
    content: `研究計画書：\n${proposalContent}`,
    apiKey, openaiApiKey, forceProvider,
  }))

  return JSON.parse(extractJson(text)) as string[]
}

export async function generateFollowUpQuestion(params: {
  question: string
  answer: string
  proposalContent: string
  apiKey?: string
  openaiApiKey?: string
  forceProvider?: 'openai'
}): Promise<{ follow_up: string; feedback: string; score: number }> {
  const { text } = await withRetry(() => generateText({
    systemInstruction: `あなたは大学院入試の面接官です。回答に対してフィードバック・採点・深掘り質問を提供してください。
採点基準：回答の的確さ・研究計画との整合性・説明の明確さ・面接での説得力を総合的に評価し、10点満点で採点してください。
JSON形式で返してください：{"feedback": "フィードバック（良い点と改善点）", "score": 7, "follow_up": "深掘り質問"}`,
    content: `研究計画書：${params.proposalContent}\n\n質問：${params.question}\n\n回答：${params.answer}`,
    apiKey: params.apiKey, openaiApiKey: params.openaiApiKey, forceProvider: params.forceProvider,
  }))

  return JSON.parse(extractJson(text))
}

export interface SimilarQuestionResult {
  passage: string
  questions: { number: string; question: string; underlined_text: string }[]
}

export function formatSimilarQuestionText(result: SimilarQuestionResult): string {
  const parts: string[] = []
  if (result.passage) parts.push(result.passage)
  result.questions.forEach(q => {
    parts.push(q.number ? `${q.number}. ${q.question}` : q.question)
  })
  return parts.join('\n\n')
}

export async function generateSimilarQuestion(params: {
  subject: SubjectType
  nursingCategory?: NursingCategory
  existingQuestions: string[]
  apiKey?: string
  openaiApiKey?: string
  forceProvider?: 'openai'
}): Promise<SimilarQuestionResult> {
  const { text } = await generateText({
    systemInstruction: `あなたは大学院入試の出題者です。「${getSubjectContext(params.subject, params.nursingCategory)}」の問題を1問作成してください。

以下のJSON形式で返答してください：
{
  "passage": "問題の英文パッセージ本文。英文読解問題でなければ空文字",
  "questions": [
    {
      "number": "問1",
      "question": "設問文（本物の入試問題のように具体的に）",
      "underlined_text": "設問が「下線部を和訳せよ」など下線部への言及を含む場合は必須。passage中の該当する英文をそのまま抜き出して記入すること。それ以外の設問は空文字"
    }
  ]
}

必ずJSONのみを返し、余分なテキストは含めないでください。`,
    content: `既存の問題例：\n${params.existingQuestions.slice(0, 3).join('\n---\n')}\n\n上記と異なる新しい問題を1問作成してください。`,
    apiKey: params.apiKey, openaiApiKey: params.openaiApiKey, forceProvider: params.forceProvider,
  })

  const parsed = JSON.parse(extractJson(text)) as SimilarQuestionResult
  return {
    passage: parsed.passage ?? '',
    questions: toArray<{ number: string; question: string; underlined_text: string }>(parsed.questions).map(q => ({
      number: q.number ?? '',
      question: q.question ?? '',
      underlined_text: q.underlined_text ?? '',
    })),
  }
}

export async function analyzeWeakAreas(params: {
  weakTags: string[]
  subject: SubjectType
  apiKey?: string
  openaiApiKey?: string
  forceProvider?: 'openai'
}): Promise<string> {
  const tagFrequency = params.weakTags.reduce((acc, tag) => {
    acc[tag] = (acc[tag] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  const { text } = await generateText({
    systemInstruction: '精神科専門看護師の受験対策アドバイザーとして、苦手分野の分析と改善アドバイスを200字程度で提供してください。',
    content: `苦手タグの出現頻度：${JSON.stringify(tagFrequency)}\n科目：${params.subject}`,
    apiKey: params.apiKey, openaiApiKey: params.openaiApiKey, forceProvider: params.forceProvider,
  })

  return text
}

export async function generateStudySchedule(params: {
  weakTags: string[]
  examDate: string
  subjectProgress: Record<string, number>
  apiKey?: string
  openaiApiKey?: string
  forceProvider?: 'openai'
}): Promise<string> {
  const daysUntilExam = Math.ceil(
    (new Date(params.examDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  )

  const { text } = await generateText({
    systemInstruction: '精神科専門看護師の大学院受験対策アドバイザーとして、今週の具体的な学習スケジュールを提案してください。箇条書きで簡潔に。',
    content: `受験まで${daysUntilExam}日\n苦手タグ（頻出順）：${params.weakTags.slice(0, 10).join(', ')}\n科目別達成度：${JSON.stringify(params.subjectProgress)}`,
    apiKey: params.apiKey, openaiApiKey: params.openaiApiKey, forceProvider: params.forceProvider,
  })

  return text
}

export async function compareProposalVersions(params: {
  prevContent: string
  nextContent: string
  prevVersion: number
  nextVersion: number
  apiKey?: string
  openaiApiKey?: string
  forceProvider?: 'openai'
}): Promise<string> {
  const { text } = await generateText({
    systemInstruction: `精神科専門看護師の大学院受験を指導する専門家として、研究計画書の2つのバージョンを比較してください。
改善された点、退化した点、全体評価を200字程度で簡潔にまとめてください。`,
    content: `v${params.prevVersion}（旧バージョン）:\n${params.prevContent}\n\n---\n\nv${params.nextVersion}（新バージョン）:\n${params.nextContent}`,
    apiKey: params.apiKey, openaiApiKey: params.openaiApiKey, forceProvider: params.forceProvider,
  })

  return text
}

export async function chatAboutExercise(params: {
  exerciseContext: string
  messages: { role: 'user' | 'assistant'; content: string }[]
  apiKey?: string
  openaiApiKey?: string
  forceProvider?: 'openai'
}): Promise<string> {
  const turns: ChatTurn[] = params.messages.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', text: m.content }))

  const { text } = await generateText({
    systemInstruction: `精神科専門看護師の大学院受験を指導する専門家として、以下の演習問題に関する質問に答えてください。\n\n演習コンテキスト：\n${params.exerciseContext}`,
    content: turns,
    apiKey: params.apiKey, openaiApiKey: params.openaiApiKey, forceProvider: params.forceProvider,
  })

  return text
}
