import { mock } from '../_mock'
import { BookMarked } from 'lucide-react'
import Link from 'next/link'

function CoachBubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <div className="shrink-0 w-9 h-9 rounded-full bg-indigo-600 flex items-center justify-center text-white text-sm font-bold shadow">AI</div>
      <div className="bg-indigo-50 border border-indigo-100 rounded-2xl rounded-tl-sm px-4 py-3 text-sm text-slate-700 leading-relaxed max-w-sm">
        {children}
      </div>
    </div>
  )
}

function UserBubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 justify-end">
      <div className="bg-white border rounded-2xl rounded-tr-sm px-4 py-3 text-sm text-slate-600 leading-relaxed max-w-sm">
        {children}
      </div>
      <div className="shrink-0 w-9 h-9 rounded-full bg-slate-200 flex items-center justify-center text-slate-500 text-xs font-bold">You</div>
    </div>
  )
}

function ScorePill({ score }: { score: number }) {
  const cls = score >= 8 ? 'bg-emerald-500' : score >= 6 ? 'bg-amber-400' : 'bg-red-400'
  return (
    <span className={`inline-flex items-center gap-1 text-white text-xs font-bold px-2.5 py-0.5 rounded-full ${cls}`}>
      {score}/10
    </span>
  )
}

export default function DemoB() {
  return (
    <div className="min-h-screen bg-slate-100 px-4 py-8">
      <div className="max-w-lg mx-auto space-y-4">
        <div className="flex items-center justify-between mb-2">
          <Link href="/demo" className="text-xs text-slate-400 hover:text-slate-600">← デモ一覧</Link>
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">B: コーチ対話型</span>
        </div>

        <div className="space-y-4">
          {/* オープニング */}
          <CoachBubble>
            お疲れさまでした！今回の結果を一緒に振り返りましょう。総合スコアは <ScorePill score={mock.score} /> でした。
          </CoachBubble>

          <CoachBubble>
            {mock.feedback_good}
          </CoachBubble>

          <CoachBubble>
            改善のポイントをお伝えします。{mock.feedback_improve}
          </CoachBubble>

          {/* 各問 */}
          {mock.questions.map((q, i) => (
            <div key={i} className="space-y-3">
              <UserBubble>
                <span className="text-xs text-slate-400 block mb-1">{q.number}の解答</span>
                {q.user_answer}
              </UserBubble>

              <CoachBubble>
                <div className="flex items-center gap-2 mb-2">
                  <span className="font-semibold">{q.number}</span>
                  <ScorePill score={q.score} />
                </div>
                <p className="mb-2">✅ {q.feedback_good}</p>
                <p>💡 {q.feedback_improve}</p>
              </CoachBubble>

              <CoachBubble>
                <span className="text-xs font-semibold text-indigo-600 block mb-1">模範解答はこちら</span>
                {q.model_answer}
              </CoachBubble>
            </div>
          ))}

          {/* 苦手タグ */}
          <CoachBubble>
            <div className="mb-2 font-semibold">今日の苦手エリアです。重点的に復習しましょう！</div>
            <div className="flex flex-wrap gap-1.5">
              {mock.weak_tags.map(t => (
                <span key={t} className="bg-indigo-100 text-indigo-700 text-xs px-2.5 py-0.5 rounded-full font-medium">{t}</span>
              ))}
            </div>
          </CoachBubble>

          {/* 単語帳 */}
          {mock.flashcards.length > 0 && (
            <CoachBubble>
              <div className="flex items-center gap-1.5 mb-2 font-semibold">
                <BookMarked size={13} />単語帳に追加しました
              </div>
              <div className="space-y-1.5">
                {mock.flashcards.map(c => (
                  <div key={c.term} className="flex gap-2 items-start">
                    <span className="text-xs font-bold text-indigo-600 shrink-0 w-16">{c.term}</span>
                    <span className="text-xs text-slate-500">{c.definition}</span>
                  </div>
                ))}
              </div>
            </CoachBubble>
          )}
        </div>
      </div>
    </div>
  )
}
