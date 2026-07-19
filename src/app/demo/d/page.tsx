'use client'

import { useState } from 'react'
import { mock } from '../_mock'
import { Star, BookMarked, AlertCircle, CheckCircle2 } from 'lucide-react'
import Link from 'next/link'

export default function DemoD() {
  const [selected, setSelected] = useState(0)
  const q = mock.questions[selected]
  const scoreColor = q.score >= 8 ? 'text-emerald-600' : q.score >= 6 ? 'text-amber-600' : 'text-red-600'
  const scoreBg = q.score >= 8 ? 'bg-emerald-100' : q.score >= 6 ? 'bg-amber-100' : 'bg-red-100'

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* ヘッダー */}
      <div className="bg-white border-b px-4 py-3 flex items-center justify-between sticky top-0 z-10">
        <Link href="/demo" className="text-xs text-slate-400 hover:text-slate-600">← デモ一覧</Link>
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-400">総合</span>
          <span className="text-sm font-black text-indigo-600">{mock.score}/10</span>
        </div>
        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">D: 比較ビュー型</span>
      </div>

      {/* 問題タブ */}
      <div className="bg-white border-b flex px-4 gap-1 sticky top-[49px] z-10">
        {mock.questions.map((qq, i) => {
          const c = qq.score >= 8 ? 'text-emerald-600' : qq.score >= 6 ? 'text-amber-600' : 'text-red-600'
          return (
            <button
              key={i}
              onClick={() => setSelected(i)}
              className={`px-3 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
                i === selected ? 'border-indigo-500 text-indigo-600' : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              {qq.number}
              <span className={`ml-1.5 font-bold ${c}`}>{qq.score}</span>
            </button>
          )
        })}
      </div>

      <div className="flex-1 px-4 py-4 max-w-2xl mx-auto w-full space-y-4">
        {/* スコアバー */}
        <div className={`rounded-xl px-4 py-3 flex items-center gap-4 ${scoreBg}`}>
          <span className={`text-2xl font-black ${scoreColor}`}>{q.score}/10</span>
          <div className="flex-1 bg-white/60 rounded-full h-2 overflow-hidden">
            <div
              className={`h-full rounded-full ${q.score >= 8 ? 'bg-emerald-500' : q.score >= 6 ? 'bg-amber-400' : 'bg-red-400'}`}
              style={{ width: `${q.score * 10}%` }}
            />
          </div>
          <div className="flex gap-0.5">
            {Array.from({ length: 10 }).map((_, i) => (
              <Star key={i} size={10} className={i < q.score ? 'fill-amber-400 text-amber-400' : 'text-slate-300'} />
            ))}
          </div>
        </div>

        {/* 比較ビュー */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white rounded-xl border px-4 py-3 space-y-2">
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wide">自分の解答</div>
            <p className="text-sm text-slate-700 leading-relaxed">{q.user_answer}</p>
          </div>
          <div className="bg-indigo-50 rounded-xl border border-indigo-100 px-4 py-3 space-y-2">
            <div className="text-xs font-semibold text-indigo-500 uppercase tracking-wide">模範解答</div>
            <p className="text-sm text-slate-700 leading-relaxed">{q.model_answer}</p>
          </div>
        </div>

        {/* フィードバック */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-emerald-50 rounded-xl border border-emerald-100 px-4 py-3">
            <div className="flex items-center gap-1.5 mb-2">
              <CheckCircle2 size={12} className="text-emerald-500" />
              <span className="text-xs font-semibold text-emerald-600">良い点</span>
            </div>
            <p className="text-xs text-emerald-800 leading-relaxed">{q.feedback_good}</p>
          </div>
          <div className="bg-amber-50 rounded-xl border border-amber-100 px-4 py-3">
            <div className="flex items-center gap-1.5 mb-2">
              <AlertCircle size={12} className="text-amber-500" />
              <span className="text-xs font-semibold text-amber-600">改善点</span>
            </div>
            <p className="text-xs text-amber-800 leading-relaxed">{q.feedback_improve}</p>
          </div>
        </div>

        {/* 全体フィードバック */}
        <div className="bg-white rounded-xl border px-4 py-3 space-y-2">
          <div className="text-xs font-semibold text-slate-400 uppercase tracking-wide">全体フィードバック</div>
          <p className="text-sm text-slate-600 leading-relaxed">{mock.feedback_good}</p>
          <p className="text-sm text-slate-500 leading-relaxed">{mock.feedback_improve}</p>
        </div>

        {/* タグ + 単語帳 */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white rounded-xl border px-4 py-3">
            <div className="flex items-center gap-1.5 mb-2">
              <AlertCircle size={12} className="text-slate-400" />
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">苦手タグ</span>
            </div>
            <div className="flex flex-wrap gap-1">
              {mock.weak_tags.map(t => (
                <span key={t} className="bg-slate-100 text-slate-600 text-xs px-2 py-0.5 rounded-full">{t}</span>
              ))}
            </div>
          </div>
          <div className="bg-white rounded-xl border px-4 py-3">
            <div className="flex items-center gap-1.5 mb-2">
              <BookMarked size={12} className="text-indigo-400" />
              <span className="text-xs font-semibold text-indigo-500 uppercase tracking-wide">単語帳</span>
            </div>
            <div className="space-y-1.5">
              {mock.flashcards.map(c => (
                <div key={c.term}>
                  <span className="text-xs font-bold text-indigo-600">{c.term}</span>
                  <p className="text-xs text-slate-400 leading-snug">{c.definition}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
