'use client'

import { useState } from 'react'
import { englishFeedbackMock as fb } from '../_mock_english_feedback'
import { CheckCircle2, AlertCircle, ChevronDown, ChevronUp, BookOpen, BookMarked, User, Star, ArrowLeft } from 'lucide-react'
import Link from 'next/link'

function scoreColor(s: number) {
  return s >= 8 ? 'text-emerald-600' : s >= 5 ? 'text-amber-600' : 'text-red-500'
}
function scoreBg(s: number) {
  return s >= 8 ? 'bg-emerald-100 text-emerald-700' : s >= 5 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-600'
}

const groupI = fb.questions.filter(q => q.number.includes('Ⅰ'))
const groupII = fb.questions.filter(q => q.number.includes('Ⅱ'))

function avg(qs: typeof fb.questions) {
  return (qs.reduce((a, q) => a + q.score, 0) / qs.length).toFixed(1)
}

// インライン展開式カード
function QuestionRow({ q }: { q: typeof fb.questions[0] }) {
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<'answer' | 'model'>('answer')

  return (
    <div className={`rounded-2xl border overflow-hidden transition-shadow ${open ? 'shadow-md' : 'shadow-sm'} bg-white`}>
      {/* collapsed header */}
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full px-4 py-3.5 flex items-center gap-3 hover:bg-slate-50 transition-colors text-left"
      >
        {/* スコアリング */}
        <div className="shrink-0 flex flex-col items-center w-10">
          <span className={`text-xl font-black ${scoreColor(q.score)}`}>{q.score}</span>
          <span className="text-[9px] text-slate-300 font-semibold">/ 10</span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-0.5">
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${scoreBg(q.score)}`}>{q.number}</span>
          </div>
          <p className="text-sm text-slate-600 font-medium truncate">{q.question}</p>
          {q.underlined_text && !open && (
            <p className="text-[10px] text-amber-600 truncate mt-0.5">▶ 下線部：{q.underlined_text.slice(0, 40)}…</p>
          )}
        </div>
        <div className="shrink-0">
          {/* スコアバー（小） */}
          <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden mb-1">
            <div
              className={`h-full rounded-full transition-all ${q.score >= 8 ? 'bg-emerald-400' : q.score >= 5 ? 'bg-amber-400' : 'bg-red-400'}`}
              style={{ width: `${q.score * 10}%` }}
            />
          </div>
          {open ? <ChevronUp size={15} className="text-slate-300 mx-auto" /> : <ChevronDown size={15} className="text-slate-300 mx-auto" />}
        </div>
      </button>

      {open && (
        <div className="border-t">
          {/* 下線部 */}
          {q.underlined_text && (
            <div className="mx-4 mt-3 px-3 py-2.5 bg-yellow-50 border border-yellow-200 rounded-xl">
              <p className="text-[10px] font-bold text-yellow-600 mb-1">【下線部テキスト】</p>
              <p className="text-sm text-yellow-900 italic leading-relaxed">{q.underlined_text}</p>
            </div>
          )}

          {/* 解答タブ切り替え */}
          <div className="mx-4 mt-3 mb-1 flex gap-1 bg-slate-100 p-0.5 rounded-xl">
            <button
              onClick={() => setTab('answer')}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${tab === 'answer' ? 'bg-white shadow text-slate-700' : 'text-slate-400 hover:text-slate-600'}`}
            >
              <User size={11} className="inline mr-1" />自分の解答
            </button>
            <button
              onClick={() => setTab('model')}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${tab === 'model' ? 'bg-white shadow text-indigo-600' : 'text-slate-400 hover:text-slate-600'}`}
            >
              <BookOpen size={11} className="inline mr-1" />模範解答
            </button>
          </div>

          <div className="mx-4 mb-3 px-3 py-2.5 bg-slate-50 rounded-xl min-h-[56px]">
            <p className="text-sm leading-relaxed text-slate-700">
              {tab === 'answer' ? q.user_answer : q.model_answer}
            </p>
          </div>

          {/* フィードバック */}
          <div className="grid grid-cols-2 gap-2 px-4 pb-4">
            <div className="bg-emerald-50 rounded-xl px-3 py-2.5">
              <div className="flex items-center gap-1 mb-1">
                <CheckCircle2 size={11} className="text-emerald-500" />
                <span className="text-[10px] font-bold text-emerald-600">良い点</span>
              </div>
              <p className="text-xs text-emerald-800 leading-relaxed">{q.feedback_good || '—'}</p>
            </div>
            <div className="bg-amber-50 rounded-xl px-3 py-2.5">
              <div className="flex items-center gap-1 mb-1">
                <AlertCircle size={11} className="text-amber-500" />
                <span className="text-[10px] font-bold text-amber-600">改善点</span>
              </div>
              <p className="text-xs text-amber-800 leading-relaxed">{q.feedback_improve || '—'}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// 大問セクション
function ProblemSection({
  roman, label, questions, color
}: {
  roman: string
  label: string
  questions: typeof fb.questions
  color: string
}) {
  const [passageOpen, setPassageOpen] = useState(false)
  const a = avg(questions)
  const aNum = parseFloat(a)

  return (
    <div>
      {/* セクションヘッダー */}
      <div className={`rounded-2xl p-4 mb-3 ${color}`}>
        <div className="flex items-start justify-between mb-3">
          <div>
            <p className="text-[10px] font-bold text-white/70 uppercase tracking-widest mb-0.5">大問</p>
            <p className="text-2xl font-black text-white">{roman}</p>
          </div>
          <div className="text-right">
            <p className={`text-3xl font-black ${scoreColor(aNum)} drop-shadow`}>{a}</p>
            <p className="text-[10px] text-white/60 font-semibold">/ 10 平均</p>
          </div>
        </div>

        {/* ミニスコアバー */}
        <div className="flex gap-1.5">
          {questions.map(q => (
            <div key={q.number} className="flex-1 flex flex-col items-center gap-0.5">
              <div className="w-full h-1 bg-white/30 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${q.score >= 8 ? 'bg-emerald-400' : q.score >= 5 ? 'bg-amber-300' : 'bg-red-400'}`}
                  style={{ width: `${q.score * 10}%` }}
                />
              </div>
              <span className="text-[9px] text-white/70 font-bold">{q.score}</span>
            </div>
          ))}
        </div>

        {/* 問題文トグル */}
        <button
          onClick={() => setPassageOpen(o => !o)}
          className="mt-3 w-full flex items-center justify-between px-3 py-2 bg-white/10 hover:bg-white/20 rounded-xl transition-colors text-white text-xs font-semibold"
        >
          <span className="flex items-center gap-1.5"><BookOpen size={12} />英文パッセージを{passageOpen ? '閉じる' : '開く'}</span>
          {passageOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
        </button>
        {passageOpen && (
          <div className="mt-2 px-3 py-2.5 bg-white/10 rounded-xl max-h-40 overflow-y-auto">
            <p className="text-[11px] text-white/90 leading-relaxed whitespace-pre-wrap">
              {fb.passage_transcript.split('\n\n').find(s => s.includes(label.replace('大問', '【大問'))) || fb.passage_transcript}
            </p>
          </div>
        )}
      </div>

      {/* 問題リスト */}
      <div className="space-y-2">
        {questions.map(q => <QuestionRow key={q.number} q={q} />)}
      </div>
    </div>
  )
}

export default function FeedbackV3() {
  const grade = fb.score >= 9 ? 'S' : fb.score >= 7 ? 'A' : fb.score >= 5 ? 'B' : 'C'

  return (
    <div className="min-h-screen bg-slate-100">
      <div className="max-w-lg mx-auto px-4 pt-4 pb-12 space-y-5">

        {/* nav */}
        <div className="flex items-center gap-2 pt-2">
          <Link href="/demo">
            <button className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600">
              <ArrowLeft size={14} /> デモ一覧
            </button>
          </Link>
          <span className="text-xs text-slate-300">／</span>
          <span className="text-xs font-semibold text-slate-600">C案：セクション縦読み型</span>
        </div>

        {/* スコアヒーロー */}
        <div className="bg-white rounded-2xl border shadow-sm px-5 py-4 flex items-center justify-between">
          <div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">総合スコア</p>
            <p className={`text-5xl font-black ${scoreColor(fb.score)}`}>
              {fb.score}<span className="text-lg font-normal text-slate-300">/10</span>
            </p>
            <div className="flex gap-0.5 mt-1.5">
              {Array.from({ length: 10 }).map((_, i) => (
                <Star key={i} size={11} className={i < fb.score ? 'fill-amber-400 text-amber-400' : 'text-slate-200'} />
              ))}
            </div>
          </div>
          <div className={`text-7xl font-black ${scoreColor(fb.score)} opacity-80`}>{grade}</div>
        </div>

        {/* 大問Ⅰ */}
        <ProblemSection
          roman="Ⅰ"
          label="大問Ⅰ"
          questions={groupI}
          color="bg-gradient-to-br from-indigo-500 to-indigo-600"
        />

        {/* 大問Ⅱ */}
        <ProblemSection
          roman="Ⅱ"
          label="大問Ⅱ"
          questions={groupII}
          color="bg-gradient-to-br from-violet-500 to-violet-600"
        />

        {/* 全体フィードバック */}
        <div className="bg-white rounded-2xl border shadow-sm px-4 py-4 space-y-3">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">全体フィードバック</p>
          <div className="flex gap-2 items-start">
            <CheckCircle2 size={14} className="text-emerald-500 shrink-0 mt-0.5" />
            <p className="text-sm text-slate-600 leading-relaxed">{fb.feedback_good}</p>
          </div>
          <div className="flex gap-2 items-start">
            <AlertCircle size={14} className="text-amber-500 shrink-0 mt-0.5" />
            <p className="text-sm text-slate-500 leading-relaxed">{fb.feedback_improve}</p>
          </div>
        </div>

        {/* 苦手タグ */}
        <div className="bg-white rounded-2xl border shadow-sm px-4 py-3">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-2">苦手タグ</p>
          <div className="flex flex-wrap gap-1.5">
            {fb.weak_tags.map(t => (
              <span key={t} className="bg-red-50 text-red-600 border border-red-100 text-xs px-2.5 py-0.5 rounded-full">{t}</span>
            ))}
          </div>
        </div>

        {/* 単語帳 */}
        {fb.flashcards.length > 0 && (
          <div className="bg-white rounded-2xl border shadow-sm px-4 py-3">
            <div className="flex items-center gap-1.5 mb-2">
              <BookMarked size={13} className="text-indigo-400" />
              <p className="text-[10px] font-bold text-indigo-500 uppercase tracking-wide">単語帳</p>
            </div>
            <div className="space-y-2">
              {fb.flashcards.map(card => (
                <div key={card.term} className="flex gap-3">
                  <span className="text-xs font-bold text-indigo-600 w-24 shrink-0">{card.term}</span>
                  <span className="text-xs text-slate-500 leading-relaxed">{card.definition}</span>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  )
}
