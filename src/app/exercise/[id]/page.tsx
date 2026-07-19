'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { AppShell } from '@/components/layout/AppShell'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { FeedbackView } from '@/components/exercise/FeedbackView'
import { UnderlinedPassage } from '@/components/ui/underlined-passage'
import { breakEnumeratedText } from '@/lib/textFormat'
import { Badge } from '@/components/ui/badge'
import { createClient } from '@/lib/supabase/client'
import { callClaudeApi } from '@/lib/callClaudeApi'
import { Exercise, ClaudeFeedback, SUBJECT_LABELS, SubjectType, NURSING_CATEGORY_LABELS, NursingCategory } from '@/types'
import { toast } from 'sonner'
import { ArrowLeft, Flag, MessageCircle, Plus, Loader2 } from 'lucide-react'
import Link from 'next/link'

type SimilarSubQuestion = { number: string; question: string; underlined_text: string }
type SimilarQuestion = { passage: string; questionsList: SimilarSubQuestion[] }

function formatQuestionText(sq: SimilarQuestion): string {
  const parts: string[] = []
  if (sq.passage) parts.push(sq.passage)
  sq.questionsList.forEach(q => parts.push(q.number ? `${q.number}. ${q.question}` : q.question))
  return parts.join('\n\n')
}

export default function ExerciseDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [exercise, setExercise] = useState<Exercise>()
  const [note, setNote] = useState('')
  const [savingNote, setSavingNote] = useState(false)
  const [similarQuestion, setSimilarQuestion] = useState<SimilarQuestion>()
  const [generatingSimilar, setGeneratingSimilar] = useState(false)
  const [similarAnswer, setSimilarAnswer] = useState('')
  const [similarFeedback, setSimilarFeedback] = useState<ClaudeFeedback>()
  const [gradingSimilar, setGradingSimilar] = useState(false)
  const supabase = createClient()

  useEffect(() => {
    const fetch = async () => {
      const { data } = await supabase.from('exercises').select('*').eq('id', id).single()
      if (data) {
        setExercise(data as Exercise)
        setNote(data.review_note ?? '')
      }
    }
    fetch()
  }, [id])

  const toggleFlag = async () => {
    if (!exercise) return
    const newFlag = !exercise.is_flagged
    await supabase.from('exercises').update({ is_flagged: newFlag }).eq('id', id)
    setExercise(prev => prev ? { ...prev, is_flagged: newFlag } : prev)
    toast.success(newFlag ? '復習フラグを付けました' : 'フラグを外しました')
  }

  const handleGenerateSimilar = async () => {
    if (!exercise) return
    setGeneratingSimilar(true)
    setSimilarFeedback(undefined)
    setSimilarAnswer('')
    try {
      const { data: pastExercises } = await supabase
        .from('exercises')
        .select('question_text')
        .eq('user_id', exercise.user_id)
        .eq('subject', exercise.subject)
        .neq('id', id)
        .not('question_text', 'is', null)
        .limit(3)
      const existingQuestions = [
        exercise.question_text,
        ...(pastExercises ?? []).map(e => e.question_text),
      ].filter(Boolean) as string[]
      const res = await callClaudeApi({
        action: 'similar_question',
        subject: exercise.subject,
        nursingCategory: exercise.nursing_category,
        existingQuestions,
      })
      if (!res.ok) {
        const err = await res.json().catch(() => null)
        toast.error(err?.error || '類似問題の生成に失敗しました')
        setGeneratingSimilar(false)
        return
      }
      const data = await res.json()
      const questionsList: SimilarSubQuestion[] =
        Array.isArray(data.questions) && data.questions.length > 0
          ? data.questions
          : [{ number: '', question: data.question || '', underlined_text: '' }]
      setSimilarQuestion({ passage: data.passage || '', questionsList })
    } catch {
      toast.error('類似問題の生成に失敗しました')
    }
    setGeneratingSimilar(false)
  }

  const handleGradeSimilar = async () => {
    if (!exercise || !similarQuestion) return
    setGradingSimilar(true)
    try {
      const questionText = formatQuestionText(similarQuestion)
      const res = await callClaudeApi({
        action: 'grade',
        subject: exercise.subject,
        nursingCategory: exercise.nursing_category,
        questionText,
        answerText: similarAnswer,
      })
      if (!res.ok) {
        const err = await res.json()
        toast.error(err.error || 'AI添削に失敗しました')
        setGradingSimilar(false)
        return
      }
      const data: ClaudeFeedback = await res.json()
      setSimilarFeedback(data)
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { data: newExercise } = await supabase.from('exercises').insert({
          user_id: user.id,
          subject: exercise.subject,
          nursing_category: exercise.nursing_category,
          question_text: questionText,
          passage_transcript: similarQuestion.passage || undefined,
          answer_text: similarAnswer,
          model_answer: data.model_answer,
          feedback_good: data.feedback_good,
          feedback_improve: data.feedback_improve,
          weak_tags: data.weak_tags,
          score: data.score,
        }).select('id').single()
        if (newExercise && data.flashcards.length > 0) {
          await supabase.from('flashcards').insert(
            data.flashcards.map(card => ({
              user_id: user.id,
              exercise_id: newExercise.id,
              term: card.term,
              definition: card.definition,
              subject: exercise.subject,
              category: exercise.nursing_category,
            }))
          )
        }
      }
      toast.success('採点完了！新しい演習として保存しました')
    } catch {
      toast.error('採点に失敗しました')
    }
    setGradingSimilar(false)
  }

  const saveNote = async () => {
    setSavingNote(true)
    await supabase.from('exercises').update({ review_note: note }).eq('id', id)
    toast.success('メモを保存しました')
    setSavingNote(false)
  }

  if (!exercise) return null

  const feedback: ClaudeFeedback = {
    model_answer: exercise.model_answer ?? '',
    feedback_good: exercise.feedback_good ?? '',
    feedback_improve: exercise.feedback_improve ?? '',
    weak_tags: exercise.weak_tags ?? [],
    score: exercise.score ?? 0,
    flashcards: [],
    questions: exercise.questions_feedback ?? [],
  }

  return (
    <AppShell>
      <div className="max-w-lg mx-auto px-4 pt-6 space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => router.back()}>
              <ArrowLeft size={18} />
            </Button>
            <div>
              <div className="flex items-center gap-2">
                <Badge variant="outline">{SUBJECT_LABELS[exercise.subject]}</Badge>
                {exercise.nursing_category && (
                  <Badge variant="outline" className="text-xs">
                    {NURSING_CATEGORY_LABELS[exercise.nursing_category as NursingCategory]}
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                {new Date(exercise.created_at).toLocaleDateString('ja-JP')}
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleFlag}
            className={exercise.is_flagged ? 'text-amber-500' : 'text-muted-foreground'}
          >
            <Flag size={18} className={exercise.is_flagged ? 'fill-current' : ''} />
          </Button>
        </div>

        {/* 問題 */}
        {exercise.question_text && (
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs text-muted-foreground uppercase tracking-wide">問題</CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{exercise.question_text}</p>
            </CardContent>
          </Card>
        )}

        {/* 添削結果 */}
        {exercise.model_answer && (
          <FeedbackView
            userAnswer={exercise.answer_text || '（画像で提出）'}
            feedback={feedback}
          />
        )}

        {/* メモ */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">メモ</p>
          <Textarea
            placeholder="気づいたことや疑問点を記録..."
            value={note}
            onChange={e => setNote(e.target.value)}
            className="text-sm resize-none min-h-20"
          />
          <Button variant="outline" size="sm" onClick={saveNote} disabled={savingNote}>
            メモを保存
          </Button>
        </div>

        {/* アクション */}
        <div className="grid grid-cols-2 gap-3">
          <Link href={`/chat/${exercise.id}`}>
            <Button variant="outline" className="w-full gap-1.5">
              <MessageCircle size={15} />
              深掘り質問
            </Button>
          </Link>
          <Button variant="outline" className="w-full gap-1.5" onClick={handleGenerateSimilar} disabled={generatingSimilar}>
            {generatingSimilar ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />}
            類似問題
          </Button>
        </div>

        {/* 類似問題セクション */}
        {similarQuestion && (
          <div className="space-y-4 border-t pt-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">類似問題</p>
            <Card className="border-0 shadow-sm">
              <CardContent className="px-4 py-4 space-y-3">
                {similarQuestion.passage && (
                  <UnderlinedPassage
                    passage={similarQuestion.passage}
                    underlines={similarQuestion.questionsList.map(qq => qq.underlined_text)}
                  />
                )}
                <div className="space-y-3">
                  {similarQuestion.questionsList.map((qq, i) => (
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
            {!similarFeedback ? (
              <div className="space-y-3">
                <Textarea
                  placeholder="解答を入力..."
                  value={similarAnswer}
                  onChange={e => setSimilarAnswer(e.target.value)}
                  className="min-h-28 text-sm resize-none"
                />
                <Button onClick={handleGradeSimilar} disabled={!similarAnswer || gradingSimilar} className="w-full">
                  {gradingSimilar ? <><Loader2 size={16} className="animate-spin mr-2" />採点中...</> : '採点する'}
                </Button>
              </div>
            ) : (
              <FeedbackView userAnswer={similarAnswer} feedback={similarFeedback} passageTranscript={similarQuestion.passage} />
            )}
          </div>
        )}

        <div className="h-2" />
      </div>
    </AppShell>
  )
}
