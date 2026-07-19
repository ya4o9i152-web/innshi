'use client'

import { useState } from 'react'
import { AppShell } from '@/components/layout/AppShell'
import { ImageUpload } from '@/components/exercise/ImageUpload'
import { FeedbackView } from '@/components/exercise/FeedbackView'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent } from '@/components/ui/card'
import { createClient } from '@/lib/supabase/client'
import { callClaudeApi } from '@/lib/callClaudeApi'
import { ClaudeFeedback, NursingCategory, NURSING_CATEGORY_LABELS } from '@/types'
import { toast } from 'sonner'
import { Loader2, ArrowLeft, MessageCircle, Plus, Trash2 } from 'lucide-react'
import Link from 'next/link'

interface ProblemGroup {
  questionMode: 'text' | 'image'
  questionText: string
  questionImages: string[]
  answerMode: 'text' | 'image'
  answerText: string
  answerImages: string[]
}

const MAX_GROUPS = 5

const emptyGroup = (): ProblemGroup => ({
  questionMode: 'image',
  questionText: '',
  questionImages: [],
  answerMode: 'image',
  answerText: '',
  answerImages: [],
})

export default function NewNursingExercisePage() {
  const [category, setCategory] = useState<NursingCategory>('disease')
  const [settingText, setSettingText] = useState('')
  const [problemGroups, setProblemGroups] = useState<ProblemGroup[]>([emptyGroup()])
  const [loading, setLoading] = useState(false)
  const [feedback, setFeedback] = useState<ClaudeFeedback>()
  const [savedExerciseId, setSavedExerciseId] = useState<string>()

  const canSubmit = problemGroups.some(g => {
    const hasQuestion = g.questionMode === 'text' ? !!g.questionText : g.questionImages.length > 0
    const hasAnswer = g.answerMode === 'text' ? !!g.answerText : g.answerImages.length > 0
    return hasQuestion && hasAnswer
  })

  const updateGroup = (index: number, patch: Partial<ProblemGroup>) =>
    setProblemGroups(prev => prev.map((g, i) => i === index ? { ...g, ...patch } : g))

  const addGroup = () => {
    if (problemGroups.length >= MAX_GROUPS) return
    setProblemGroups(prev => [...prev, emptyGroup()])
  }

  const removeGroup = (index: number) =>
    setProblemGroups(prev => prev.filter((_, i) => i !== index))

  const handleSubmit = async () => {
    if (!canSubmit) return
    setLoading(true)
    try {
      const imageGroups = problemGroups.map((g, i) => ({
        label: `大問${i + 1}`,
        questionImages: g.questionMode === 'image' ? g.questionImages : [],
        questionText: g.questionMode === 'text' ? g.questionText : '',
        answerImages: g.answerMode === 'image' ? g.answerImages : [],
        answerText: g.answerMode === 'text' ? g.answerText : '',
      }))

      const res = await callClaudeApi({
        action: 'grade',
        subject: 'nursing',
        nursingCategory: category,
        questionText: settingText ? `【設問】\n${settingText}` : '',
        imageGroups,
      })
      if (!res.ok) {
        const err = await res.json()
        toast.error(err.error || 'AI添削に失敗しました')
        setLoading(false)
        return
      }
      const data: ClaudeFeedback = await res.json()
      setFeedback(data)

      if (data.score === 0 && data.ocr_warning) {
        toast.error(data.ocr_warning)
        setLoading(false)
        return
      }

      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { data: exercise } = await supabase.from('exercises').insert({
          user_id: user.id,
          subject: 'nursing',
          nursing_category: category,
          question_text: data.question_summary || null,
          answer_text: data.answer_transcript || null,
          model_answer: data.model_answer,
          feedback_good: data.feedback_good,
          feedback_improve: data.feedback_improve,
          weak_tags: data.weak_tags,
          score: data.score,
          questions_feedback: data.questions?.length ? data.questions : null,
          question_summary: data.question_summary || null,
          answer_transcript: data.answer_transcript || null,
          passage_transcript: data.passage_transcript || null,
          questions_transcript: data.questions_transcript || null,
        }).select('id').single()

        if (exercise) {
          setSavedExerciseId(exercise.id)
          if (data.flashcards.length > 0) {
            await supabase.from('flashcards').insert(
              data.flashcards.map(card => ({
                user_id: user.id,
                exercise_id: exercise.id,
                term: card.term,
                definition: card.definition,
                subject: 'nursing',
                category: NURSING_CATEGORY_LABELS[category],
              }))
            )
          }
        }
      }
      toast.success('添削完了！')
    } catch {
      toast.error('エラーが発生しました')
    }
    setLoading(false)
  }

  return (
    <AppShell>
      <div className="max-w-lg mx-auto px-4 pt-6 space-y-5">
        <div className="flex items-center gap-3">
          <Link href="/nursing">
            <Button variant="ghost" size="icon" className="h-9 w-9">
              <ArrowLeft size={18} />
            </Button>
          </Link>
          <div>
            <h1 className="text-lg font-bold">精神看護学演習</h1>
            <p className="text-xs text-muted-foreground">カテゴリ別演習</p>
          </div>
        </div>

        {!feedback ? (
          <div className="space-y-4">
            {/* カテゴリ選択 */}
            <div className="space-y-2">
              <Label className="text-sm font-semibold">カテゴリ</Label>
              <Select value={category} onValueChange={v => setCategory(v as NursingCategory)}>
                <SelectTrigger className="h-11">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(NURSING_CATEGORY_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* 設問（全大問共通・任意） */}
            <div className="space-y-2">
              <Label className="text-sm font-semibold">
                設問 <span className="text-xs font-normal text-muted-foreground">（任意）</span>
              </Label>
              <Textarea
                placeholder="問1・問2などの設問（例：問1 この患者への看護介入を述べよ）"
                value={settingText}
                onChange={e => setSettingText(e.target.value)}
                className="min-h-16 text-sm resize-none"
              />
            </div>

            {/* 大問グループ */}
            {problemGroups.map((group, i) => (
              <Card key={i} className="border shadow-sm">
                <CardContent className="px-4 py-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-primary">大問 {i + 1}</span>
                    {problemGroups.length > 1 && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10"
                        onClick={() => removeGroup(i)}
                      >
                        <Trash2 size={14} />
                      </Button>
                    )}
                  </div>

                  {/* 問題文 */}
                  <div className="space-y-2">
                    <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">問題文</Label>
                    <Tabs
                      value={group.questionMode}
                      onValueChange={v => updateGroup(i, { questionMode: v as 'text' | 'image' })}
                    >
                      <TabsList className="w-full">
                        <TabsTrigger value="text" className="flex-1">テキスト入力</TabsTrigger>
                        <TabsTrigger value="image" className="flex-1">写真アップロード</TabsTrigger>
                      </TabsList>
                      <TabsContent value="text" className="mt-3">
                        <Textarea
                          placeholder="事例・問題の本文を入力..."
                          value={group.questionText}
                          onChange={e => updateGroup(i, { questionText: e.target.value })}
                          className="min-h-28 text-sm resize-none"
                        />
                      </TabsContent>
                      <TabsContent value="image" className="mt-3">
                        <ImageUpload
                          label={`大問${i + 1}の問題`}
                          values={group.questionImages}
                          onChange={imgs => updateGroup(i, { questionImages: imgs })}
                          maxFiles={6}
                        />
                      </TabsContent>
                    </Tabs>
                  </div>

                  {/* 解答 */}
                  <div className="space-y-2">
                    <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">解答</Label>
                    <Tabs
                      value={group.answerMode}
                      onValueChange={v => updateGroup(i, { answerMode: v as 'text' | 'image' })}
                    >
                      <TabsList className="w-full">
                        <TabsTrigger value="text" className="flex-1">テキスト入力</TabsTrigger>
                        <TabsTrigger value="image" className="flex-1">写真アップロード</TabsTrigger>
                      </TabsList>
                      <TabsContent value="text" className="mt-3">
                        <Textarea
                          placeholder="自分の解答を入力..."
                          value={group.answerText}
                          onChange={e => updateGroup(i, { answerText: e.target.value })}
                          className="min-h-28 text-sm resize-none"
                        />
                      </TabsContent>
                      <TabsContent value="image" className="mt-3">
                        <ImageUpload
                          label={`大問${i + 1}の解答`}
                          values={group.answerImages}
                          onChange={imgs => updateGroup(i, { answerImages: imgs })}
                          maxFiles={4}
                        />
                      </TabsContent>
                    </Tabs>
                  </div>
                </CardContent>
              </Card>
            ))}

            {/* 大問を追加 */}
            {problemGroups.length < MAX_GROUPS && (
              <Button
                variant="outline"
                className="w-full border-dashed"
                onClick={addGroup}
              >
                <Plus size={16} className="mr-2" />
                大問を追加
              </Button>
            )}

            <Button
              onClick={handleSubmit}
              disabled={!canSubmit || loading}
              className="w-full h-12 text-base"
            >
              {loading ? (
                <><Loader2 size={18} className="animate-spin mr-2" />添削中...</>
              ) : '添削する'}
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <FeedbackView
              userAnswer={feedback.answer_transcript || '（画像で提出）'}
              feedback={feedback}
            />
            <div className="grid grid-cols-2 gap-3">
              {savedExerciseId && (
                <Link href={`/chat/${savedExerciseId}`}>
                  <Button variant="outline" className="w-full">
                    <MessageCircle size={16} className="mr-2" />
                    深掘り質問
                  </Button>
                </Link>
              )}
              <Button
                onClick={() => {
                  setFeedback(undefined)
                  setSettingText('')
                  setProblemGroups([emptyGroup()])
                  setSavedExerciseId(undefined)
                }}
                variant="default"
                className="w-full"
              >
                次の問題へ
              </Button>
            </div>
          </div>
        )}
        <div className="h-2" />
      </div>
    </AppShell>
  )
}
