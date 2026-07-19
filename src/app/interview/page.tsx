'use client'

import { useState, useEffect, useRef } from 'react'
import { AppShell } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { createClient } from '@/lib/supabase/client'
import { callClaudeApi } from '@/lib/callClaudeApi'
import { Md } from '@/components/ui/markdown'
import { ResearchProposal, InterviewSession, InterviewQuestion, FollowUpQA } from '@/types'
import { toast } from 'sonner'
import { Loader2, MessageCircle, Camera, FileText, ChevronDown, ChevronUp, History } from 'lucide-react'

type Phase = 'loading' | 'no_proposal' | 'setup' | 'practicing' | 'complete' | 'history'
type InputMode = 'photo' | 'text'

function ScoreBadge({ score }: { score: number }) {
  const color = score >= 8
    ? 'bg-green-100 text-green-700 border-green-200'
    : score >= 6
    ? 'bg-amber-100 text-amber-700 border-amber-200'
    : 'bg-red-100 text-red-700 border-red-200'
  return (
    <span className={`inline-flex items-center gap-0.5 text-xs font-bold px-2 py-0.5 rounded-full border ${color}`}>
      {score}<span className="font-normal opacity-70">/10</span>
    </span>
  )
}

// 1問分の履歴カード
function QuestionHistoryCard({ q, index }: { q: InterviewQuestion; index: number }) {
  const [open, setOpen] = useState(false)
  const answered = !!q.answer

  return (
    <Card className="border-0 shadow-sm">
      <button
        className="w-full px-4 py-3 flex items-center justify-between text-left"
        onClick={() => setOpen(v => !v)}
        disabled={!answered}
      >
        <div className="flex items-center gap-2 min-w-0">
          <Badge variant={answered ? 'default' : 'secondary'} className="shrink-0">
            Q{index + 1}
          </Badge>
          {answered && q.score != null && <ScoreBadge score={q.score} />}
          <p className="text-sm line-clamp-1 text-left">{q.question}</p>
        </div>
        {answered && (
          open ? <ChevronUp size={14} className="shrink-0 text-muted-foreground" />
               : <ChevronDown size={14} className="shrink-0 text-muted-foreground" />
        )}
        {!answered && <span className="text-xs text-muted-foreground shrink-0">未回答</span>}
      </button>

      {open && answered && (
        <div className="px-4 pb-4 space-y-3 border-t pt-3">
          {/* 質問 */}
          <div className="bg-primary/5 rounded-lg px-3 py-2.5 border-l-4 border-l-primary">
            <p className="text-xs font-semibold text-primary mb-1">質問</p>
            <p className="text-sm leading-relaxed">{q.question}</p>
          </div>

          {/* あなたの回答 */}
          <div className="bg-blue-50/80 rounded-lg px-3 py-2.5">
            <p className="text-xs font-semibold text-blue-700 mb-1">あなたの回答</p>
            <p className="text-sm text-blue-900 leading-relaxed whitespace-pre-wrap">{q.answer}</p>
          </div>

          {/* フィードバック */}
          {q.feedback && (
            <div className="bg-green-50/80 rounded-lg px-3 py-2.5">
              <p className="text-xs font-semibold text-green-700 mb-1">フィードバック</p>
              <div className="text-sm text-green-800"><Md>{q.feedback}</Md></div>
            </div>
          )}

          {/* 深掘りQ&A */}
          {q.follow_ups?.map((fu, fi) => (
            <div key={fi} className="space-y-2 pl-3 border-l-2 border-amber-300">
              <div className="bg-amber-50/80 rounded-lg px-3 py-2.5">
                <p className="text-xs font-semibold text-amber-700 mb-1 flex items-center gap-1">
                  <MessageCircle size={10} />深掘り質問
                </p>
                <p className="text-sm text-amber-800 leading-relaxed">{fu.question}</p>
              </div>
              {fu.answer && (
                <div className="bg-blue-50/60 rounded-lg px-3 py-2.5">
                  <p className="text-xs font-semibold text-blue-700 mb-1">あなたの回答</p>
                  <p className="text-sm text-blue-900 leading-relaxed whitespace-pre-wrap">{fu.answer}</p>
                </div>
              )}
              {fu.feedback && (
                <div className="bg-green-50/60 rounded-lg px-3 py-2.5">
                  <p className="text-xs font-semibold text-green-700 mb-1">フィードバック</p>
                  <div className="text-sm text-green-800"><Md>{fu.feedback}</Md></div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}

export default function InterviewPage() {
  const [phase, setPhase] = useState<Phase>('loading')
  const [proposals, setProposals] = useState<ResearchProposal[]>([])
  const [selectedProposal, setSelectedProposal] = useState<ResearchProposal>()
  const [showProposalSelect, setShowProposalSelect] = useState(false)

  // 登録フォーム
  const [inputMode, setInputMode] = useState<InputMode>('photo')
  const [newTitle, setNewTitle] = useState('')
  const [newContent, setNewContent] = useState('')
  const [imagePreview, setImagePreview] = useState<string>()
  const [extractedText, setExtractedText] = useState<string>()
  const [extracting, setExtracting] = useState(false)
  const [saving, setSaving] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // 練習
  const [questionCount, setQuestionCount] = useState(3)
  const [questions, setQuestions] = useState<InterviewQuestion[]>([])
  const [currentIdx, setCurrentIdx] = useState(0)
  const [answer, setAnswer] = useState('')
  const [followUp, setFollowUp] = useState<string>()
  const [feedbackText, setFeedbackText] = useState<string>()
  const [loading, setLoading] = useState(false)
  const [generatingQuestions, setGeneratingQuestions] = useState(false)
  const [sessionId, setSessionId] = useState<string>()

  // 深掘り回答
  const [showFollowUpInput, setShowFollowUpInput] = useState(false)
  const [followUpAnswer, setFollowUpAnswer] = useState('')
  const [followUpFeedback, setFollowUpFeedback] = useState<string>()
  const [followUpLoading, setFollowUpLoading] = useState(false)

  // エラー・リトライ
  const [answerError, setAnswerError] = useState<string>()
  const [followUpError, setFollowUpError] = useState<string>()

  // 履歴パネル（練習中）
  const [showHistory, setShowHistory] = useState(false)

  // 過去セッション履歴
  const [sessions, setSessions] = useState<InterviewSession[]>([])
  const [sessionsLoading, setSessionsLoading] = useState(false)
  const [expandedSessionId, setExpandedSessionId] = useState<string>()

  const supabase = createClient()

  useEffect(() => {
    const fetchProposals = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data } = await supabase
        .from('research_proposals')
        .select('*')
        .eq('user_id', user.id)
        .order('version', { ascending: false })
      const list = data ?? []
      setProposals(list)
      if (list.length > 0) {
        setSelectedProposal(list[0])
        setPhase('setup')
      } else {
        setPhase('no_proposal')
      }
    }
    fetchProposals()
  }, [])

  const openHistory = async () => {
    setPhase('history')
    if (sessions.length > 0) return
    setSessionsLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      const { data } = await supabase
        .from('interview_sessions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
      setSessions(data ?? [])
    }
    setSessionsLoading(false)
  }

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const base64 = await new Promise<string>(resolve => {
      const reader = new FileReader()
      reader.onload = ev => {
        const img = new Image()
        img.onload = () => {
          const MAX = 1200
          const scale = Math.min(1, MAX / Math.max(img.width, img.height))
          const canvas = document.createElement('canvas')
          canvas.width = img.width * scale
          canvas.height = img.height * scale
          canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
          resolve(canvas.toDataURL('image/jpeg', 0.8).split(',')[1])
        }
        img.src = ev.target!.result as string
      }
      reader.readAsDataURL(file)
    })
    setImagePreview(base64)
    setExtractedText(undefined)
    setExtracting(true)
    try {
      const res = await callClaudeApi({ action: 'extract_proposal_image', imageBase64: base64 })
      const { text } = await res.json()
      setExtractedText(text)
    } catch {
      toast.error('テキストの抽出に失敗しました')
    }
    setExtracting(false)
  }

  const saveProposal = async () => {
    const content = inputMode === 'photo' ? extractedText : newContent
    if (!content) return
    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const nextVersion = proposals.length > 0 ? proposals[0].version + 1 : 1
    const { data: saved } = await supabase
      .from('research_proposals')
      .insert({ user_id: user.id, version: nextVersion, title: newTitle || null, content })
      .select('*')
      .single()
    if (saved) {
      const next = [saved, ...proposals]
      setProposals(next)
      setSelectedProposal(saved)
      toast.success(`v${nextVersion} を保存しました`)
      setNewTitle('')
      setNewContent('')
      setImagePreview(undefined)
      setExtractedText(undefined)
      setPhase('setup')
    }
    setSaving(false)
  }

  const startPractice = async () => {
    if (!selectedProposal) return
    setGeneratingQuestions(true)
    setPhase('practicing')
    setShowHistory(false)
    try {
      const res = await callClaudeApi({ action: 'interview_questions', proposalContent: selectedProposal.content, count: questionCount })
      const { questions: qs } = await res.json()
      const questionList: InterviewQuestion[] = qs.map((q: string) => ({ question: q }))
      setQuestions(questionList)
      setCurrentIdx(0)
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { data: session } = await supabase
          .from('interview_sessions')
          .insert({ user_id: user.id, proposal_id: selectedProposal.id, questions: questionList })
          .select('id')
          .single()
        if (session) setSessionId(session.id)
      }
    } catch {
      toast.error('質問の生成に失敗しました')
      setPhase('setup')
    }
    setGeneratingQuestions(false)
  }

  const submitAnswer = async () => {
    if (!answer || !selectedProposal) return
    setLoading(true)
    setAnswerError(undefined)
    try {
      const res = await callClaudeApi({
        action: 'follow_up',
        question: questions[currentIdx].question,
        answer,
        proposalContent: selectedProposal.content,
      })
      if (!res.ok) {
        const msg = res.status === 429
          ? 'APIの利用制限に達しました。少し待ってから再試行してください。'
          : 'エラーが発生しました。再試行してください。'
        setAnswerError(msg)
        setLoading(false)
        return
      }
      const data = await res.json()
      setFollowUp(data.follow_up)
      setFeedbackText(data.feedback)
      const updated = [...questions]
      updated[currentIdx] = { ...updated[currentIdx], answer, feedback: data.feedback, score: data.score }
      setQuestions(updated)
      if (sessionId) {
        await supabase.from('interview_sessions').update({ questions: updated }).eq('id', sessionId)
      }
    } catch {
      setAnswerError('エラーが発生しました。再試行してください。')
    }
    setLoading(false)
  }

  const submitFollowUpAnswer = async () => {
    if (!followUpAnswer || !followUp || !selectedProposal) return
    setFollowUpLoading(true)
    setFollowUpError(undefined)
    try {
      const res = await callClaudeApi({
        action: 'follow_up',
        question: followUp,
        answer: followUpAnswer,
        proposalContent: selectedProposal.content,
      })
      if (!res.ok) {
        const msg = res.status === 429
          ? 'APIの利用制限に達しました。少し待ってから再試行してください。'
          : 'エラーが発生しました。再試行してください。'
        setFollowUpError(msg)
        setFollowUpLoading(false)
        return
      }
      const data = await res.json()
      setFollowUpFeedback(data.feedback)
      const followUpQA: FollowUpQA = { question: followUp, answer: followUpAnswer, feedback: data.feedback }
      const updated = [...questions]
      updated[currentIdx] = {
        ...updated[currentIdx],
        follow_ups: [...(updated[currentIdx].follow_ups ?? []), followUpQA],
      }
      setQuestions(updated)
      if (sessionId) {
        await supabase.from('interview_sessions').update({ questions: updated }).eq('id', sessionId)
      }
    } catch {
      setFollowUpError('エラーが発生しました。再試行してください。')
    }
    setFollowUpLoading(false)
  }

  const nextQuestion = () => {
    const isLast = currentIdx >= questions.length - 1
    setCurrentIdx(i => i + 1)
    setAnswer('')
    setFollowUp(undefined)
    setFeedbackText(undefined)
    setShowFollowUpInput(false)
    setFollowUpAnswer('')
    setFollowUpFeedback(undefined)
    setAnswerError(undefined)
    setFollowUpError(undefined)
    setShowHistory(false)
    if (isLast) setPhase('complete')
  }

  const restart = () => {
    setQuestions([])
    setCurrentIdx(0)
    setAnswer('')
    setFollowUp(undefined)
    setFeedbackText(undefined)
    setShowFollowUpInput(false)
    setFollowUpAnswer('')
    setFollowUpFeedback(undefined)
    setAnswerError(undefined)
    setFollowUpError(undefined)
    setSessionId(undefined)
    setShowHistory(false)
    setPhase('setup')
  }

  const answeredCount = questions.filter(q => !!q.answer).length

  // ---- レンダリング ----

  if (phase === 'loading') {
    return (
      <AppShell>
        <div className="flex justify-center items-center h-48">
          <Loader2 className="animate-spin text-muted-foreground" size={24} />
        </div>
      </AppShell>
    )
  }

  return (
    <AppShell>
      <div className="max-w-lg mx-auto px-4 pt-6 space-y-5">

        {/* ヘッダー */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">面接対策</h1>
            <p className="text-sm text-muted-foreground">深掘り質問シミュレーション</p>
          </div>
          {/* 練習中：履歴ボタン */}
          {phase === 'practicing' && !generatingQuestions && answeredCount > 0 && (
            <button
              onClick={() => setShowHistory(v => !v)}
              className="flex items-center gap-1.5 text-xs text-muted-foreground border border-border rounded-lg px-3 py-1.5 hover:bg-muted/50 transition-colors"
            >
              <History size={13} />
              回答履歴 {answeredCount}問
            </button>
          )}
        </div>

        {/* ===== 計画書なし：インライン登録 ===== */}
        {phase === 'no_proposal' && (
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">研究計画書を登録して始める</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Button variant={inputMode === 'photo' ? 'default' : 'outline'} size="sm" className="flex-1 gap-1.5" onClick={() => setInputMode('photo')}>
                  <Camera size={14} />写真で登録
                </Button>
                <Button variant={inputMode === 'text' ? 'default' : 'outline'} size="sm" className="flex-1 gap-1.5" onClick={() => setInputMode('text')}>
                  <FileText size={14} />テキストで登録
                </Button>
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm">タイトル（任意）</Label>
                <Input placeholder="例：第1稿" value={newTitle} onChange={e => setNewTitle(e.target.value)} />
              </div>
              {inputMode === 'photo' ? (
                <div className="space-y-3">
                  <input ref={fileInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleImageChange} />
                  {!imagePreview ? (
                    <button onClick={() => fileInputRef.current?.click()} className="w-full border-2 border-dashed border-border rounded-xl p-8 flex flex-col items-center gap-2 text-muted-foreground hover:border-primary/50 hover:bg-muted/50 transition-all">
                      <Camera size={28} />
                      <p className="text-sm font-medium">タップして写真を選択</p>
                      <p className="text-xs">カメラで撮影 または アルバムから選択</p>
                    </button>
                  ) : (
                    <div className="space-y-3">
                      <div className="relative">
                        <img src={`data:image/jpeg;base64,${imagePreview}`} alt="計画書プレビュー" className="w-full rounded-xl object-contain max-h-48 bg-muted" />
                        <button onClick={() => { setImagePreview(undefined); setExtractedText(undefined) }} className="absolute top-2 right-2 bg-black/50 text-white rounded-full px-2 py-0.5 text-xs">撮り直す</button>
                      </div>
                      {extracting ? (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Loader2 size={14} className="animate-spin" />テキストを読み取り中...
                        </div>
                      ) : extractedText ? (
                        <div className="space-y-1.5">
                          <Label className="text-sm">読み取り結果（編集可）</Label>
                          <Textarea value={extractedText} onChange={e => setExtractedText(e.target.value)} className="min-h-32 text-sm resize-none" />
                        </div>
                      ) : null}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Label className="text-sm">研究計画書の内容</Label>
                  <Textarea placeholder="研究計画書の内容を貼り付けてください..." value={newContent} onChange={e => setNewContent(e.target.value)} className="min-h-40 text-sm resize-none" />
                </div>
              )}
              <Button onClick={saveProposal} disabled={saving || (inputMode === 'photo' ? !extractedText : !newContent)} className="w-full h-12 text-base">
                {saving ? <><Loader2 size={16} className="animate-spin mr-2" />保存中...</> : '保存して練習を開始'}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* ===== 計画書あり：ワンタップ開始 ===== */}
        {phase === 'setup' && selectedProposal && (
          <div className="space-y-4">
            <Card className="border-0 shadow-sm">
              <CardContent className="px-4 py-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground">使用する研究計画書</p>
                    <p className="font-medium text-sm mt-0.5">v{selectedProposal.version}　{selectedProposal.title ?? '無題'}</p>
                  </div>
                  {proposals.length > 1 && (
                    <button className="text-xs text-primary underline" onClick={() => setShowProposalSelect(v => !v)}>変更</button>
                  )}
                </div>
                {showProposalSelect && (
                  <select className="w-full p-2 rounded-lg border border-border text-sm bg-background" value={selectedProposal.id}
                    onChange={e => {
                      const p = proposals.find(p => p.id === e.target.value)
                      if (p) { setSelectedProposal(p); setShowProposalSelect(false) }
                    }}>
                    {proposals.map(p => <option key={p.id} value={p.id}>v{p.version}　{p.title ?? '無題'}</option>)}
                  </select>
                )}
              </CardContent>
            </Card>
            <div className="flex items-center gap-3">
              <Label className="text-sm shrink-0">問題数</Label>
              <div className="flex gap-1.5">
                {[1, 3, 5, 10].map(n => (
                  <button
                    key={n}
                    onClick={() => setQuestionCount(n)}
                    className={`w-10 h-9 rounded-lg text-sm font-medium border transition-colors ${
                      questionCount === n
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'border-border text-muted-foreground hover:border-primary/50'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <Button onClick={startPractice} className="w-full h-12 text-base">練習を開始する（{questionCount}問）</Button>
            <div className="flex justify-between">
              <button className="text-xs text-muted-foreground underline" onClick={() => { setPhase('no_proposal'); setInputMode('photo') }}>
                ＋ 新しい計画書を登録する
              </button>
              <button className="text-xs text-muted-foreground flex items-center gap-1 underline" onClick={openHistory}>
                <History size={11} />過去の練習履歴
              </button>
            </div>
          </div>
        )}

        {/* ===== 質問生成中 ===== */}
        {phase === 'practicing' && generatingQuestions && (
          <Card className="border-0 shadow-sm">
            <CardContent className="py-12 flex flex-col items-center gap-3">
              <Loader2 size={28} className="animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">面接質問を生成中...</p>
            </CardContent>
          </Card>
        )}

        {/* ===== 練習中：履歴パネル ===== */}
        {phase === 'practicing' && !generatingQuestions && showHistory && (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-muted-foreground px-1">これまでの回答</p>
            {questions.slice(0, currentIdx).map((q, i) => (
              <QuestionHistoryCard key={i} q={q} index={i} />
            ))}
            <button className="w-full text-xs text-muted-foreground py-1" onClick={() => setShowHistory(false)}>
              閉じる
            </button>
          </div>
        )}

        {/* ===== 練習中：現在の問題 ===== */}
        {phase === 'practicing' && !generatingQuestions && questions.length > 0 && currentIdx < questions.length && !showHistory && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Badge variant="secondary">{currentIdx + 1} / {questions.length}問</Badge>
            </div>

            {/* 質問 */}
            <Card className="border-0 bg-primary/5 border-l-4 border-l-primary">
              <CardContent className="px-4 py-4">
                <p className="text-sm font-medium leading-relaxed">{questions[currentIdx].question}</p>
              </CardContent>
            </Card>

            {!followUp ? (
              /* 回答入力 */
              <div className="space-y-3">
                <Textarea
                  placeholder="回答を入力してください..."
                  value={answer}
                  onChange={e => setAnswer(e.target.value)}
                  className="min-h-32 text-sm resize-none"
                />
                {answerError && (
                  <Card className="border-0 bg-red-50/80">
                    <CardContent className="px-4 py-3 flex items-center justify-between gap-3">
                      <p className="text-xs text-red-700 leading-relaxed">{answerError}</p>
                      <Button size="sm" variant="outline" onClick={submitAnswer} disabled={loading} className="shrink-0 text-xs">
                        再試行
                      </Button>
                    </CardContent>
                  </Card>
                )}
                <Button onClick={submitAnswer} disabled={!answer || loading} className="w-full h-12">
                  {loading ? <><Loader2 size={18} className="animate-spin mr-2" />評価中...</> : '回答する'}
                </Button>
              </div>
            ) : (
              /* フィードバック表示 */
              <div className="space-y-3">
                {/* あなたの回答 */}
                <Card className="border-0 bg-blue-50/80">
                  <CardContent className="px-4 py-3">
                    <p className="text-xs font-semibold text-blue-700 mb-1">あなたの回答</p>
                    <p className="text-sm text-blue-900 leading-relaxed whitespace-pre-wrap">{answer}</p>
                  </CardContent>
                </Card>

                {/* フィードバック */}
                <Card className="border-0 bg-green-50/80">
                  <CardContent className="px-4 py-3">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-xs font-semibold text-green-700">フィードバック</p>
                      {questions[currentIdx].score != null && <ScoreBadge score={questions[currentIdx].score!} />}
                    </div>
                    <div className="text-sm text-green-800">{feedbackText && <Md>{feedbackText}</Md>}</div>
                  </CardContent>
                </Card>

                {/* 深掘り質問 */}
                <Card className="border-0 bg-amber-50/80 border-l-4 border-l-amber-400">
                  <CardContent className="px-4 py-3 space-y-3">
                    <div>
                      <p className="text-xs font-semibold text-amber-700 mb-1 flex items-center gap-1">
                        <MessageCircle size={12} />深掘り質問
                      </p>
                      <p className="text-sm text-amber-800 leading-relaxed">{followUp}</p>
                    </div>

                    {!followUpFeedback ? (
                      <>
                        <button className="flex items-center gap-1 text-xs text-amber-700 font-medium" onClick={() => setShowFollowUpInput(v => !v)}>
                          {showFollowUpInput ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                          {showFollowUpInput ? '入力を閉じる' : 'この質問にも答える（任意）'}
                        </button>
                        {showFollowUpInput && (
                          <div className="space-y-2">
                            <Textarea
                              placeholder="深掘り質問への回答..."
                              value={followUpAnswer}
                              onChange={e => setFollowUpAnswer(e.target.value)}
                              className="min-h-24 text-sm resize-none bg-white/70"
                            />
                            {followUpError && (
                              <Card className="border-0 bg-red-50/80">
                                <CardContent className="px-3 py-2 flex items-center justify-between gap-3">
                                  <p className="text-xs text-red-700 leading-relaxed">{followUpError}</p>
                                  <Button size="sm" variant="outline" onClick={submitFollowUpAnswer} disabled={followUpLoading} className="shrink-0 text-xs">
                                    再試行
                                  </Button>
                                </CardContent>
                              </Card>
                            )}
                            <Button size="sm" onClick={submitFollowUpAnswer} disabled={!followUpAnswer || followUpLoading} className="w-full">
                              {followUpLoading ? <><Loader2 size={14} className="animate-spin mr-1" />評価中...</> : '回答する'}
                            </Button>
                          </div>
                        )}
                      </>
                    ) : (
                      /* 深掘り回答＋フィードバック */
                      <div className="space-y-2 border-t border-amber-200 pt-3">
                        <div className="bg-blue-50/60 rounded-lg px-3 py-2.5">
                          <p className="text-xs font-semibold text-blue-700 mb-1">あなたの回答</p>
                          <p className="text-sm text-blue-900 leading-relaxed whitespace-pre-wrap">{followUpAnswer}</p>
                        </div>
                        <div className="bg-green-50/60 rounded-lg px-3 py-2.5">
                          <p className="text-xs font-semibold text-green-700 mb-1">フィードバック</p>
                          <div className="text-sm text-green-800">{followUpFeedback && <Md>{followUpFeedback}</Md>}</div>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Button onClick={nextQuestion} className="w-full">
                  {currentIdx < questions.length - 1 ? '次の質問へ' : '練習を終了'}
                </Button>
              </div>
            )}
          </div>
        )}

        {/* ===== 完了 ===== */}
        {phase === 'complete' && (
          <div className="space-y-5">
            <Card className="border-0 shadow-sm">
              <CardContent className="py-8 text-center space-y-3">
                <p className="text-lg font-bold">面接練習完了！</p>
                <p className="text-muted-foreground text-sm">{questions.length}問すべて回答しました</p>
                {(() => {
                  const scored = questions.filter(q => q.score != null)
                  if (scored.length === 0) return null
                  const avg = scored.reduce((s, q) => s + q.score!, 0) / scored.length
                  const color = avg >= 8 ? 'text-green-600' : avg >= 6 ? 'text-amber-600' : 'text-red-600'
                  return (
                    <div className="pt-1">
                      <p className="text-xs text-muted-foreground mb-1">セッション平均スコア</p>
                      <p className={`text-3xl font-bold ${color}`}>
                        {avg.toFixed(1)}<span className="text-base font-normal text-muted-foreground">/10</span>
                      </p>
                    </div>
                  )
                })()}
                <div className="flex flex-col gap-2 items-center">
                  <Button onClick={restart}>もう一度練習する</Button>
                  <button className="text-xs text-muted-foreground underline flex items-center gap-1" onClick={openHistory}>
                    <History size={11} />過去の練習履歴を見る
                  </button>
                </div>
              </CardContent>
            </Card>

            {/* 全問履歴 */}
            <div className="space-y-2">
              <p className="text-sm font-semibold px-1 flex items-center gap-1.5">
                <History size={14} />回答履歴
              </p>
              {questions.map((q, i) => (
                <QuestionHistoryCard key={i} q={q} index={i} />
              ))}
            </div>
          </div>
        )}

        {/* ===== 過去セッション履歴 ===== */}
        {phase === 'history' && (
          <div className="space-y-4">
            <button
              className="text-xs text-primary flex items-center gap-1"
              onClick={() => setPhase(proposals.length > 0 ? 'setup' : 'no_proposal')}
            >
              ← 戻る
            </button>

            <div className="flex items-center gap-2">
              <History size={14} className="text-muted-foreground" />
              <h2 className="text-sm font-semibold">過去の練習履歴</h2>
            </div>

            {sessionsLoading ? (
              <div className="flex justify-center py-10">
                <Loader2 size={22} className="animate-spin text-muted-foreground" />
              </div>
            ) : sessions.length === 0 ? (
              <Card className="border-0 shadow-sm">
                <CardContent className="py-10 text-center">
                  <p className="text-sm text-muted-foreground">まだ練習履歴がありません</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {sessions.map(session => {
                  const proposal = proposals.find(p => p.id === session.proposal_id)
                  const answered = session.questions.filter(q => !!q.answer).length
                  const total = session.questions.length
                  const isExpanded = expandedSessionId === session.id

                  return (
                    <Card key={session.id} className="border-0 shadow-sm">
                      <button
                        className="w-full px-4 py-3 flex items-center justify-between text-left"
                        onClick={() => setExpandedSessionId(isExpanded ? undefined : session.id)}
                      >
                        <div className="space-y-0.5">
                          <p className="text-sm font-medium">
                            {new Date(session.created_at).toLocaleDateString('ja-JP', { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </p>
                          <div className="flex items-center gap-2">
                            {proposal && (
                              <span className="text-xs text-muted-foreground">v{proposal.version} {proposal.title ?? '無題'}</span>
                            )}
                            <Badge variant="secondary" className="text-xs">{answered}/{total}問回答</Badge>
                          </div>
                        </div>
                        {isExpanded
                          ? <ChevronUp size={14} className="shrink-0 text-muted-foreground" />
                          : <ChevronDown size={14} className="shrink-0 text-muted-foreground" />
                        }
                      </button>

                      {isExpanded && (
                        <div className="px-4 pb-4 space-y-2 border-t pt-3">
                          {session.questions.map((q, i) => (
                            <QuestionHistoryCard key={i} q={q} index={i} />
                          ))}
                        </div>
                      )}
                    </Card>
                  )
                })}
              </div>
            )}
          </div>
        )}

      </div>
    </AppShell>
  )
}
