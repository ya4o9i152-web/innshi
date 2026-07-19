'use client'

import { useState } from 'react'
import { englishFeedbackMock as fb } from '../_mock_english_feedback'
import { CheckCircle2, AlertCircle, ChevronLeft, ChevronRight, Eye, EyeOff, BookOpen, ChevronDown, ChevronUp, ArrowLeft, Star } from 'lucide-react'
import Link from 'next/link'

function scoreColor(s: number) {
  return s >= 8 ? 'text-emerald-600' : s >= 5 ? 'text-amber-600' : 'text-red-500'
}
function scoreBg(s: number) {
  return s >= 8 ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : s >= 5 ? 'bg-amber-100 text-amber-700 border-amber-200' : 'bg-red-100 text-red-600 border-red-200'
}
function scoreRing(s: number) {
  return s >= 8 ? 'ring-emerald-300' : s >= 5 ? 'ring-amber-300' : 'ring-red-300'
}

const questions = fb.questions

export default function FeedbackV2() {
  const [idx, setIdx] = useState(0)
  const [showModel, setShowModel] = useState(false)
  const [passageOpen, setPassageOpen] = useState(false)

  const q = questions[idx]
  const total = questions.length

  function go(n: number) {
    setIdx(Math.max(0, Math.min(total - 1, n)))
    setShowModel(false)
  }

  const grade = fb.score >= 9 ? 'S' : fb.score >= 7 ? 'A' : fb.score >= 5 ? 'B' : 'C'

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100">
      <div className="max-w-lg mx-auto px-4 pt-4 pb-12 space-y-4">

        {/* nav */}
        <div className="flex items-center gap-2 pt-2">
          <Link href="/demo">
            <button className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600">
              <ArrowLeft size={14} /> デモ一覧
            </button>
          </Link>
          <span className="text-xs text-slate-300">／</span>
          <span className="text-xs font-semibold text-slate-600">B案：ワンカード・ステップ型</span>
        </div>

        {/* ヘッダースコア */}
        <div className="flex items-center gap-3 bg-white rounded-2xl border shadow-sm px-4 py-3">
          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center bg-slate-50 ring-2 ${scoreRing(fb.score)}`}>
            <span className={`text-2xl font-black ${scoreColor(fb.score)}`}>{grade}</span>
          </div>
          <div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">総合スコア</p>
            <p className={`text-2xl font-black ${scoreColor(fb.score)}`}>
              {fb.score}<span className="text-sm font-normal text-slate-300">/10</span>
            </p>
            <div className="flex gap-0.5 mt-0.5">
              {Array.from({ length: 10 }).map((_, i) => (
                <Star key={i} size={9} className={i < fb.score ? 'fill-amber-400 text-amber-400' : 'text-slate-200'} />
              ))}
            </div>
          </div>
          <div className="ml-auto text-right">
            <p className="text-[10px] text-slate-400">全{total}問</p>
            <p className="text-xs font-bold text-slate-600">{questions.filter(q => q.score >= 8).length}問 優秀</p>
          </div>
        </div>

        {/* 問題文パネル（折りたたみ） */}
        <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
          <button
            onClick={() => setPassageOpen(o => !o)}
            className="w-full flex items-center justify-between px-4 py-3 hover:bg-slate-50 transition-colors"
          >
            <div className="flex items-center gap-2">
              <BookOpen size={14} className="text-indigo-400" />
              <span className="text-sm font-semibold text-slate-600">英文パッセージ（参照用）</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-slate-400">{passageOpen ? '閉じる' : '開く'}</span>
              {passageOpen ? <ChevronUp size={15} className="text-slate-400" /> : <ChevronDown size={15} className="text-slate-400" />}
            </div>
          </button>
          {passageOpen && (
            <div className="border-t px-4 py-3 max-h-56 overflow-y-auto">
              <p className="text-xs text-slate-500 leading-relaxed whitespace-pre-wrap">{fb.passage_transcript}</p>
            </div>
          )}
        </div>

        {/* 問題ナビ（ドット） */}
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-bold text-slate-500">{idx + 1} / {total} 問目</span>
          <div className="flex gap-1 overflow-x-auto max-w-[220px] py-1">
            {questions.map((q, i) => (
              <button
                key={i}
                onClick={() => go(i)}
                className={`shrink-0 w-5 h-5 rounded-full transition-all border ${
                  i === idx
                    ? `${scoreBg(q.score)} border scale-110`
                    : q.score === 0
                    ? 'bg-red-100 border-red-200'
                    : q.score >= 8
                    ? 'bg-emerald-100 border-emerald-200'
                    : 'bg-amber-100 border-amber-200'
                }`}
              />
            ))}
          </div>
        </div>

        {/* メインカード */}
        <div className="bg-white rounded-3xl border shadow-md overflow-hidden">

          {/* カードヘッダー */}
          <div className={`px-5 py-4 ${q.score >= 8 ? 'bg-emerald-50' : q.score >= 5 ? 'bg-amber-50' : 'bg-red-50'}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-1">{q.number}</p>
                <p className="text-sm font-bold text-slate-700 leading-snug">{q.question}</p>
              </div>
              <div className="shrink-0 text-center">
                <div className={`text-2xl font-black ${scoreColor(q.score)}`}>{q.score}</div>
                <div className="text-[10px] text-slate-400 font-semibold">/ 10</div>
              </div>
            </div>
            {q.underlined_text && (
              <div className="mt-3 px-3 py-2.5 bg-yellow-50 border border-yellow-200 rounded-xl">
                <p className="text-[10px] font-bold text-yellow-600 mb-1">【下線部】</p>
                <p className="text-xs text-yellow-900 leading-relaxed italic">{q.underlined_text}</p>
              </div>
            )}
          </div>

          {/* 自分の解答 */}
          <div className="px-5 py-4 border-b">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-2">自分の解答</p>
            <p className="text-sm text-slate-700 leading-relaxed">{q.user_answer}</p>
          </div>

          {/* 模範解答（トグル） */}
          <div className="px-5 py-4 border-b bg-indigo-50/30">
            <div className="flex items-center justify-between mb-2">
              <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-wide">模範解答</p>
              <button
                onClick={() => setShowModel(o => !o)}
                className="flex items-center gap-1 text-[10px] font-semibold text-indigo-500 hover:text-indigo-700 transition-colors"
              >
                {showModel ? <EyeOff size={12} /> : <Eye size={12} />}
                {showModel ? '非表示' : '表示する'}
              </button>
            </div>
            {showModel ? (
              <p className="text-sm text-slate-700 leading-relaxed">{q.model_answer}</p>
            ) : (
              <div className="flex gap-1.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="h-2 flex-1 bg-indigo-100 rounded-full" />
                ))}
              </div>
            )}
          </div>

          {/* フィードバック */}
          <div className="grid grid-cols-2 divide-x">
            <div className="px-4 py-4 bg-emerald-50/40">
              <div className="flex items-center gap-1.5 mb-2">
                <CheckCircle2 size={13} className="text-emerald-500" />
                <span className="text-[10px] font-bold text-emerald-600">良い点</span>
              </div>
              <p className="text-xs text-emerald-800 leading-relaxed">{q.feedback_good || '—'}</p>
            </div>
            <div className="px-4 py-4 bg-amber-50/40">
              <div className="flex items-center gap-1.5 mb-2">
                <AlertCircle size={13} className="text-amber-500" />
                <span className="text-[10px] font-bold text-amber-600">改善点</span>
              </div>
              <p className="text-xs text-amber-800 leading-relaxed">{q.feedback_improve || '—'}</p>
            </div>
          </div>
        </div>

        {/* ← 前 / 次 → ナビ */}
        <div className="flex gap-3">
          <button
            onClick={() => go(idx - 1)}
            disabled={idx === 0}
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl border bg-white shadow-sm text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
          >
            <ChevronLeft size={16} /> 前の問題
          </button>
          <button
            onClick={() => go(idx + 1)}
            disabled={idx === total - 1}
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl border bg-indigo-600 shadow-sm text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
          >
            次の問題 <ChevronRight size={16} />
          </button>
        </div>

        {/* 全体フィードバック */}
        <div className="bg-white rounded-2xl border shadow-sm px-4 py-4 space-y-2.5">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">全体フィードバック</p>
          <div className="flex gap-2">
            <CheckCircle2 size={14} className="text-emerald-500 shrink-0 mt-0.5" />
            <p className="text-sm text-slate-600 leading-relaxed">{fb.feedback_good}</p>
          </div>
          <div className="flex gap-2">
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

      </div>
    </div>
  )
}
