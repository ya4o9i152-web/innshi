'use client'

import { useState, useEffect, useRef } from 'react'
import { AppShell } from '@/components/layout/AppShell'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { createClient } from '@/lib/supabase/client'
import { callClaudeApi } from '@/lib/callClaudeApi'
import { FeedbackView } from '@/components/exercise/FeedbackView'
import { UnderlinedPassage } from '@/components/ui/underlined-passage'
import { breakEnumeratedText } from '@/lib/textFormat'
import { ClaudeFeedback, MockExam, NursingCategory, SUBJECT_LABELS, SubjectType } from '@/types'
import { toast } from 'sonner'
import { Loader2, Clock, Play, CheckCircle2, History } from 'lucide-react'

type SimilarSubQuestion = { number: string; question: string; underlined_text: string }

type MockQuestion = {
  subject: SubjectType
  nursingCategory?: NursingCategory
  passage: string
  questionsList: SimilarSubQuestion[]
  questionText: string
  answerText: string
  feedback?: ClaudeFeedback
}

function formatQuestionText(passage: string, questionsList: SimilarSubQuestion[]): string {
  const parts: string[] = []
  if (passage) parts.push(passage)
  questionsList.forEach(q => parts.push(q.number ? `${q.number}. ${q.question}` : q.question))
  return parts.join('\n\n')
}

const TIME_OPTIONS = [30, 60, 90, 120]

const FALLBACK_SEEDS: Record<'english' | 'nursing', string[]> = {
  english: ['医療・看護系の英文（研究論文や医学記事）の読解・和訳問題'],
  nursing: [
    '統合失調症患者への治療的コミュニケーションについて論述させる問題',
    '精神保健福祉法における任意入院・医療保護入院の要件を説明させる問題',
  ],
}

export default function MockExamPage() {
  const [started, setStarted] = useState(false)
  const [timeLimit, setTimeLimit] = useState(60)
  const [timeLeft, setTimeLeft] = useState(0)
  const [currentIdx, setCurrentIdx] = useState(0)
  const [questions, setQuestions] = useState<MockQuestion[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [completed, setCompleted] = useState(false)
  const [overallFeedback, setOverallFeedback] = useState<string>()
  const [generating, setGenerating] = useState(false)
  const [pastResults, setPastResults] = useState<MockExam[]>([])
  const [loadingPast, setLoadingPast] = useState(false)
  const timerRef = useRef<NodeJS.Timeout | undefined>(undefined)
  const supabase = createClient()

  useEffect(() => {
    const fetchPast = async () => {
      setLoadingPast(true)
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { setLoadingPast(false); return }
      const { data } = await supabase
        .from('mock_exams')
        .select('*')
        .eq('user_id', user.id)
        .order('completed_at', { ascending: false })
        .limit(5)
      setPastResults(data ?? [])
      setLoadingPast(false)
    }
    fetchPast()
  }, [])

  useEffect(() => {
    if (started && timeLeft > 0 && !completed) {
      timerRef.current = setTimeout(() => setTimeLeft(t => t - 1), 1000)
    } else if (timeLeft === 0 && started && !completed) {
      handleComplete()
    }
    return () => clearTimeout(timerRef.current)
  }, [started, timeLeft, completed])

  const generateQuestions = async () => {
    setGenerating(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data: exercises } = await supabase
        .from('exercises')
        .select('question_text, passage_transcript, questions_transcript, subject, nursing_category')
        .eq('user_id', user.id)
        .not('question_text', 'is', null)
        .limit(20)

      type PastExercise = { question_text: string | null; passage_transcript: string | null; questions_transcript: string | null; nursing_category: NursingCategory | null }
      const seedOf = (e: PastExercise) => [e.passage_transcript, e.questions_transcript].filter(Boolean).join('\n\n') || e.question_text || ''

      const englishEx = (exercises ?? []).filter(e => e.subject === 'english') as PastExercise[]
      const nursingEx = (exercises ?? []).filter(e => e.subject === 'nursing') as PastExercise[]
      const shuffled = <T,>(arr: T[]) => [...arr].sort(() => Math.random() - 0.5)
      const nursingPool = shuffled(nursingEx)
      const englishPick = shuffled(englishEx)[0]

      const slots: { subject: SubjectType; nursingCategory?: NursingCategory; seed: string }[] = [
        { subject: 'english', seed: englishPick ? seedOf(englishPick) : FALLBACK_SEEDS.english[0] },
        { subject: 'nursing', nursingCategory: nursingPool[0]?.nursing_category ?? undefined, seed: nursingPool[0] ? seedOf(nursingPool[0]) : FALLBACK_SEEDS.nursing[0] },
        { subject: 'nursing', nursingCategory: nursingPool[1]?.nursing_category ?? undefined, seed: nursingPool[1] ? seedOf(nursingPool[1]) : FALLBACK_SEEDS.nursing[1] },
      ]

      // 過去問をそのまま出題せず、その内容を種にAIで新規問題を生成する
      const failedReasons: string[] = []
      const mockQs: MockQuestion[] = await Promise.all(slots.map(async slot => {
        const fallback = { passage: '', questionsList: [{ number: '', question: slot.seed, underlined_text: '' }] }
        try {
          const res = await callClaudeApi({
            action: 'similar_question',
            subject: slot.subject,
            nursingCategory: slot.nursingCategory,
            existingQuestions: [slot.seed],
          })
          if (!res.ok) {
            const err = await res.json().catch(() => null)
            failedReasons.push(err?.error || `HTTP ${res.status}`)
            return {
              subject: slot.subject, nursingCategory: slot.nursingCategory,
              ...fallback, questionText: formatQuestionText(fallback.passage, fallback.questionsList), answerText: '',
            }
          }
          const data = await res.json()
          const passage: string = data.passage || ''
          const questionsList: SimilarSubQuestion[] =
            Array.isArray(data.questions) && data.questions.length > 0
              ? data.questions
              : fallback.questionsList
          if (!data.passage && !(Array.isArray(data.questions) && data.questions.length > 0)) failedReasons.push('AIの応答が空でした')
          return {
            subject: slot.subject,
            nursingCategory: slot.nursingCategory,
            passage,
            questionsList,
            questionText: formatQuestionText(passage, questionsList),
            answerText: '',
          }
        } catch (e) {
          failedReasons.push(String(e))
          return {
            subject: slot.subject, nursingCategory: slot.nursingCategory,
            ...fallback, questionText: formatQuestionText(fallback.passage, fallback.questionsList), answerText: '',
          }
        }
      }))

      setQuestions(mockQs)
      setStarted(true)
      setTimeLeft(timeLimit * 60)
      setCurrentIdx(0)
      if (failedReasons.length > 0) {
        toast.error(`${failedReasons.length}問はAI生成に失敗: ${[...new Set(failedReasons)].join(' / ')}`)
      }
    } catch {
      toast.error('エラーが発生しました')
    }
    setGenerating(false)
  }

  const handleComplete = async () => {
    clearTimeout(timerRef.current)
    setCompleted(true)
    setSubmitting(true)

    const feedbacks: ClaudeFeedback[] = []
    const updatedQs = [...questions]

    let failedCount = 0
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i]
      if (!q.answerText) continue
      try {
        const res = await callClaudeApi({
          action: 'grade',
          subject: q.subject,
          nursingCategory: q.nursingCategory,
          questionText: q.questionText,
          answerText: q.answerText,
        })
        if (!res.ok) { failedCount++; continue }
        const fb: ClaudeFeedback = await res.json()
        updatedQs[i] = { ...q, feedback: fb }
        feedbacks.push(fb)
      } catch {
        failedCount++
      }
    }

    setQuestions(updatedQs)
    if (failedCount > 0) {
      toast.error(`${failedCount}問の採点に失敗しました`)
    }

    if (feedbacks.length > 0) {
      const avgScore = Math.round(feedbacks.reduce((a, f) => a + f.score, 0) / feedbacks.length * 10) / 10
      const allWeakTags = feedbacks.flatMap(f => f.weak_tags)
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        await supabase.from('mock_exams').insert({
          user_id: user.id,
          subjects: ['english', 'nursing'],
          time_limit_minutes: timeLimit,
          completed_at: new Date().toISOString(),
          total_score: Math.round(avgScore),
          overall_feedback: `平均スコア: ${avgScore}点 / 苦手タグ: ${[...new Set(allWeakTags)].join(', ')}`,
        })
      }
      setOverallFeedback(`平均スコア: ${avgScore}点 / 主な苦手分野: ${[...new Set(allWeakTags)].slice(0, 5).join(', ')}`)
    }
    setSubmitting(false)
    toast.success('模擬試験完了！')
  }

  const formatTime = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
  const urgency = timeLeft < 300 && timeLeft > 0

  if (!started) {
    return (
      <AppShell>
        <div className="max-w-lg mx-auto px-4 pt-6 space-y-5">
          <div>
            <h1 className="text-xl font-bold">模擬試験</h1>
            <p className="text-sm text-muted-foreground">時間制限付き本番練習</p>
          </div>
          <Card className="border-0 shadow-sm">
            <CardContent className="px-4 py-5 space-y-4">
              <div>
                <p className="text-sm font-semibold mb-2">試験時間を選択</p>
                <div className="grid grid-cols-4 gap-2">
                  {TIME_OPTIONS.map(t => (
                    <Button
                      key={t}
                      variant={timeLimit === t ? 'default' : 'outline'}
                      onClick={() => setTimeLimit(t)}
                      className="text-sm"
                    >
                      {t}分
                    </Button>
                  ))}
                </div>
              </div>
              <div className="text-sm text-muted-foreground space-y-1 border-t pt-3">
                <p>• 英語 1問 + 精神看護学 2問（計3問）</p>
                <p>• 試験中は添削なし、終了後に一括フィードバック</p>
              </div>
              <Button onClick={generateQuestions} disabled={generating} className="w-full h-12 gap-2">
                {generating ? <Loader2 size={18} className="animate-spin" /> : <Play size={18} />}
                試験を開始する
              </Button>
            </CardContent>
          </Card>

          {loadingPast ? (
            <div className="flex justify-center py-4">
              <Loader2 size={20} className="animate-spin text-muted-foreground" />
            </div>
          ) : pastResults.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                <History size={14} />
                過去の結果
              </p>
              {pastResults.map(exam => (
                <Card key={exam.id} className="border-0 shadow-sm">
                  <CardContent className="px-4 py-3 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">
                        {exam.completed_at ? new Date(exam.completed_at).toLocaleDateString('ja-JP') : '-'}
                      </span>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs">{exam.time_limit_minutes}分</Badge>
                        <Badge className="text-xs">{exam.total_score ?? '-'}点</Badge>
                      </div>
                    </div>
                    {exam.overall_feedback && (
                      <p className="text-xs text-muted-foreground line-clamp-2">{exam.overall_feedback}</p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </AppShell>
    )
  }

  if (completed) {
    return (
      <AppShell>
        <div className="max-w-lg mx-auto px-4 pt-6 space-y-5">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={24} className="text-green-600" />
            <h1 className="text-xl font-bold">試験終了</h1>
          </div>
          {submitting ? (
            <Card className="border-0 shadow-sm">
              <CardContent className="py-10 text-center">
                <Loader2 size={24} className="animate-spin text-primary mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">採点中...</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {overallFeedback && (
                <Card className="border-0 bg-primary/5">
                  <CardContent className="px-4 py-4">
                    <p className="text-xs font-semibold text-primary mb-1.5">総合結果</p>
                    <p className="text-sm">{overallFeedback}</p>
                  </CardContent>
                </Card>
              )}
              {questions.map((q, i) => q.feedback && (
                <div key={i} className="space-y-2">
                  <Badge variant="outline">{SUBJECT_LABELS[q.subject]}</Badge>
                  <FeedbackView userAnswer={q.answerText} feedback={q.feedback} passageTranscript={q.passage} />
                </div>
              ))}
              <Button onClick={() => {
                setStarted(false)
                setCompleted(false)
                setQuestions([])
                setOverallFeedback(undefined)
              }} className="w-full">
                もう一度試験する
              </Button>
            </div>
          )}
        </div>
      </AppShell>
    )
  }

  const q = questions[currentIdx]

  return (
    <AppShell>
      <div className="max-w-lg mx-auto px-4 pt-6 space-y-4">
        {/* タイマー */}
        <div className={`flex items-center justify-between p-3 rounded-xl ${urgency ? 'bg-red-50' : 'bg-muted/50'}`}>
          <div className="flex items-center gap-2">
            <Clock size={16} className={urgency ? 'text-red-500' : 'text-muted-foreground'} />
            <span className={`text-lg font-mono font-bold ${urgency ? 'text-red-600' : ''}`}>
              {formatTime(timeLeft)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary">{currentIdx + 1} / {questions.length}</Badge>
            <Badge variant="outline">{SUBJECT_LABELS[q.subject]}</Badge>
          </div>
        </div>
        <Progress value={((timeLimit * 60 - timeLeft) / (timeLimit * 60)) * 100} className="h-1" />

        {/* 問題 */}
        <Card className="border-0 shadow-sm">
          <CardContent className="px-4 py-4 space-y-3">
            {q.passage && (
              <UnderlinedPassage passage={q.passage} underlines={q.questionsList.map(qq => qq.underlined_text)} />
            )}
            <div className="space-y-3">
              {q.questionsList.map((qq, i) => (
                <div key={i}>
                  <p className="text-sm font-medium leading-relaxed whitespace-pre-wrap">
                    {qq.number ? `${qq.number}. ` : ''}{breakEnumeratedText(qq.question)}
                  </p>
                  {qq.underlined_text && (
                    <div className="mt-2 px-3 py-2 bg-yellow-50 border border-yellow-200 rounded-lg">
                      <div className="text-xs font-semibold text-yellow-700 mb-1">下線部</div>
                      <p className="text-sm text-yellow-900 leading-relaxed italic">{qq.underlined_text}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* 解答 */}
        <Textarea
          placeholder="解答を入力..."
          value={q.answerText}
          onChange={e => {
            const updated = [...questions]
            updated[currentIdx] = { ...q, answerText: e.target.value }
            setQuestions(updated)
          }}
          className="min-h-36 text-sm resize-none"
        />

        <div className="grid grid-cols-2 gap-3">
          {currentIdx < questions.length - 1 ? (
            <>
              <Button variant="outline" onClick={() => setCurrentIdx(i => i - 1)} disabled={currentIdx === 0}>
                前へ
              </Button>
              <Button onClick={() => setCurrentIdx(i => i + 1)}>
                次へ
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={() => setCurrentIdx(i => i - 1)}>
                前へ
              </Button>
              <Button onClick={handleComplete} className="bg-green-600 hover:bg-green-700">
                提出する
              </Button>
            </>
          )}
        </div>
      </div>
    </AppShell>
  )
}
