import { mock } from '../_mock'
import { Star, CheckCircle2, AlertCircle, BookMarked, Award } from 'lucide-react'
import Link from 'next/link'

function Step({ number, children }: { number: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4">
      <div className="flex flex-col items-center">
        <div className="w-8 h-8 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0 shadow">{number}</div>
        <div className="w-px flex-1 bg-indigo-100 mt-1" />
      </div>
      <div className="pb-8 flex-1 min-w-0">{children}</div>
    </div>
  )
}

function FinalStep({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex gap-4">
      <div className="flex flex-col items-center">
        <div className="w-8 h-8 rounded-full bg-slate-300 text-white text-xs font-bold flex items-center justify-center shrink-0">
          <Award size={14} />
        </div>
      </div>
      <div className="flex-1 min-w-0 pb-4">{children}</div>
    </div>
  )
}

export default function DemoE() {
  const grade = mock.score >= 9 ? 'S' : mock.score >= 8 ? 'A' : mock.score >= 6 ? 'B' : 'C'
  const scoreColor = mock.score >= 8 ? 'text-emerald-600' : mock.score >= 5 ? 'text-amber-600' : 'text-red-600'

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="max-w-lg mx-auto">
        <div className="flex items-center justify-between mb-8">
          <Link href="/demo" className="text-xs text-slate-400 hover:text-slate-600">← デモ一覧</Link>
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">E: タイムライン型</span>
        </div>

        {/* Step 1: 総合結果 */}
        <Step number="1">
          <div className="bg-white rounded-2xl border shadow-sm px-5 py-5">
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3">採点完了</div>
            <div className="flex items-end gap-3">
              <div className={`text-5xl font-black ${scoreColor}`}>
                {mock.score}<span className="text-lg font-normal text-slate-400">/10</span>
              </div>
              <div className={`text-3xl font-black ${scoreColor} mb-1`}>{grade}</div>
            </div>
            <div className="flex gap-0.5 mt-2">
              {Array.from({ length: 10 }).map((_, i) => (
                <Star key={i} size={13} className={i < mock.score ? 'fill-amber-400 text-amber-400' : 'text-slate-200'} />
              ))}
            </div>
          </div>
        </Step>

        {/* Step 2: 全体良い点 */}
        <Step number="2">
          <div className="bg-emerald-50 border border-emerald-100 rounded-2xl px-5 py-4">
            <div className="flex items-center gap-1.5 mb-2">
              <CheckCircle2 size={13} className="text-emerald-500" />
              <span className="text-xs font-semibold text-emerald-600 uppercase tracking-wide">全体の良い点</span>
            </div>
            <p className="text-sm text-emerald-800 leading-relaxed">{mock.feedback_good}</p>
          </div>
        </Step>

        {/* Step 3〜: 各問 */}
        {mock.questions.map((q, i) => {
          const sc = q.score >= 8 ? 'text-emerald-600 bg-emerald-100' : q.score >= 6 ? 'text-amber-600 bg-amber-100' : 'text-red-600 bg-red-100'
          return (
            <Step key={i} number={String(i + 3)}>
              <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
                <div className="flex items-center justify-between px-5 py-3 border-b">
                  <span className="font-bold text-sm">{q.number}</span>
                  <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${sc}`}>{q.score}/10</span>
                </div>
                <div className="px-5 py-4 space-y-3">
                  <div>
                    <div className="text-xs font-semibold text-slate-400 mb-1">自分の解答</div>
                    <p className="text-sm text-slate-600 leading-relaxed">{q.user_answer}</p>
                  </div>
                  <div className="border-t pt-3">
                    <div className="text-xs font-semibold text-indigo-500 mb-1">模範解答</div>
                    <p className="text-sm text-slate-700 leading-relaxed">{q.model_answer}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 border-t pt-3">
                    <div>
                      <div className="flex items-center gap-1 mb-1">
                        <CheckCircle2 size={10} className="text-emerald-500" />
                        <span className="text-xs font-semibold text-emerald-600">良い点</span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">{q.feedback_good}</p>
                    </div>
                    <div>
                      <div className="flex items-center gap-1 mb-1">
                        <AlertCircle size={10} className="text-amber-500" />
                        <span className="text-xs font-semibold text-amber-600">改善点</span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">{q.feedback_improve}</p>
                    </div>
                  </div>
                </div>
              </div>
            </Step>
          )
        })}

        {/* Step: 改善点 */}
        <Step number={String(mock.questions.length + 3)}>
          <div className="bg-amber-50 border border-amber-100 rounded-2xl px-5 py-4">
            <div className="flex items-center gap-1.5 mb-2">
              <AlertCircle size={13} className="text-amber-500" />
              <span className="text-xs font-semibold text-amber-600 uppercase tracking-wide">全体の改善点</span>
            </div>
            <p className="text-sm text-amber-800 leading-relaxed">{mock.feedback_improve}</p>
          </div>
        </Step>

        {/* 最終: タグ + 単語帳 */}
        <FinalStep>
          <div className="bg-white rounded-2xl border shadow-sm px-5 py-5 space-y-4">
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <AlertCircle size={12} className="text-slate-400" />
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">苦手タグ</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {mock.weak_tags.map(t => (
                  <span key={t} className="bg-slate-100 text-slate-600 text-xs px-2.5 py-0.5 rounded-full">{t}</span>
                ))}
              </div>
            </div>
            <div className="border-t pt-3">
              <div className="flex items-center gap-1.5 mb-2">
                <BookMarked size={12} className="text-indigo-400" />
                <span className="text-xs font-semibold text-indigo-500 uppercase tracking-wide">単語帳に追加</span>
              </div>
              <div className="space-y-2">
                {mock.flashcards.map(c => (
                  <div key={c.term} className="flex gap-3 items-start">
                    <span className="text-xs font-bold text-indigo-600 shrink-0 w-20">{c.term}</span>
                    <span className="text-xs text-slate-400 leading-relaxed">{c.definition}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </FinalStep>
      </div>
    </div>
  )
}
