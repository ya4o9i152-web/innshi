import { mock } from '../_mock'
import { CheckCircle2, AlertCircle, Star, BookMarked, ChevronDown } from 'lucide-react'
import Link from 'next/link'

function ScoreBadge({ score }: { score: number }) {
  const cls = score >= 8 ? 'bg-emerald-100 text-emerald-700' : score >= 6 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'
  return <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${cls}`}>{score}/10</span>
}

export default function DemoA() {
  const grade = mock.score >= 9 ? 'S' : mock.score >= 8 ? 'A' : mock.score >= 6 ? 'B' : mock.score >= 4 ? 'C' : 'D'
  const scoreColor = mock.score >= 8 ? 'text-emerald-600' : mock.score >= 5 ? 'text-amber-600' : 'text-red-600'

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="max-w-lg mx-auto space-y-4">
        <div className="flex items-center justify-between mb-2">
          <Link href="/demo" className="text-xs text-slate-400 hover:text-slate-600">← デモ一覧</Link>
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">A: スコアカード型</span>
        </div>

        {/* ヒーローカード */}
        <div className="bg-white rounded-2xl border shadow-sm px-6 py-5 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-400 font-semibold uppercase tracking-wide mb-1">総合スコア</div>
            <div className={`text-5xl font-black ${scoreColor}`}>
              {mock.score}<span className="text-xl font-normal text-slate-400">/10</span>
            </div>
            <div className="flex gap-0.5 mt-2">
              {Array.from({ length: 10 }).map((_, i) => (
                <Star key={i} size={12} className={i < mock.score ? 'fill-amber-400 text-amber-400' : 'text-slate-200'} />
              ))}
            </div>
          </div>
          <div className={`text-7xl font-black ${scoreColor} opacity-90`}>{grade}</div>
        </div>

        {/* 各問カード */}
        <div className="space-y-3">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide px-1">各問の結果</div>
          {mock.questions.map((q, i) => (
            <div key={i} className="bg-white rounded-xl border shadow-sm overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b bg-slate-50">
                <span className="text-sm font-bold">{q.number}</span>
                <ScoreBadge score={q.score} />
              </div>
              <div className="px-4 py-3 space-y-3">
                <div>
                  <div className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1">自分の解答</div>
                  <p className="text-sm text-slate-600 leading-relaxed">{q.user_answer}</p>
                </div>
                <div>
                  <div className="text-xs font-semibold text-indigo-500 uppercase tracking-wide mb-1">模範解答</div>
                  <p className="text-sm text-slate-700 leading-relaxed">{q.model_answer}</p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-emerald-50 rounded-lg px-3 py-2">
                    <div className="flex items-center gap-1 mb-1">
                      <CheckCircle2 size={11} className="text-emerald-500" />
                      <span className="text-xs font-semibold text-emerald-600">良い点</span>
                    </div>
                    <p className="text-xs text-emerald-800 leading-relaxed">{q.feedback_good}</p>
                  </div>
                  <div className="bg-amber-50 rounded-lg px-3 py-2">
                    <div className="flex items-center gap-1 mb-1">
                      <AlertCircle size={11} className="text-amber-500" />
                      <span className="text-xs font-semibold text-amber-600">改善点</span>
                    </div>
                    <p className="text-xs text-amber-800 leading-relaxed">{q.feedback_improve}</p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* 全体フィードバック */}
        <div className="bg-white rounded-xl border shadow-sm px-4 py-4 space-y-2">
          <div className="text-xs font-semibold text-slate-400 uppercase tracking-wide">全体フィードバック</div>
          <p className="text-sm text-slate-600 leading-relaxed">{mock.feedback_good}</p>
          <p className="text-sm text-slate-500 leading-relaxed">{mock.feedback_improve}</p>
        </div>

        {/* タグ */}
        <div className="bg-white rounded-xl border shadow-sm px-4 py-3">
          <div className="flex items-center gap-1.5 mb-2">
            <AlertCircle size={12} className="text-slate-400" />
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">苦手タグ</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {mock.weak_tags.map(t => (
              <span key={t} className="bg-slate-100 text-slate-600 text-xs px-2 py-0.5 rounded-full">{t}</span>
            ))}
          </div>
        </div>

        {/* 単語帳 */}
        <div className="bg-white rounded-xl border shadow-sm px-4 py-3">
          <div className="flex items-center gap-1.5 mb-2">
            <BookMarked size={12} className="text-indigo-400" />
            <span className="text-xs font-semibold text-indigo-500 uppercase tracking-wide">単語帳</span>
          </div>
          <div className="space-y-1.5">
            {mock.flashcards.map(c => (
              <div key={c.term} className="flex gap-3 items-start">
                <span className="text-xs font-bold text-indigo-600 shrink-0 w-20">{c.term}</span>
                <span className="text-xs text-slate-500 leading-relaxed">{c.definition}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
