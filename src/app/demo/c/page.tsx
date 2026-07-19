'use client'

import { useState } from 'react'
import { mock } from '../_mock'
import { ChevronLeft, ChevronRight, RotateCcw, BookMarked } from 'lucide-react'
import Link from 'next/link'

type Card =
  | { type: 'score' }
  | { type: 'question'; index: number; side: 'front' | 'back' }
  | { type: 'tags' }

function buildCards(): Card[] {
  const cards: Card[] = [{ type: 'score' }]
  mock.questions.forEach((_, i) => {
    cards.push({ type: 'question', index: i, side: 'front' })
    cards.push({ type: 'question', index: i, side: 'back' })
  })
  cards.push({ type: 'tags' })
  return cards
}

const cards = buildCards()

export default function DemoC() {
  const [pos, setPos] = useState(0)
  const card = cards[pos]
  const isFirst = pos === 0
  const isLast = pos === cards.length - 1

  function ScoreCard() {
    const grade = mock.score >= 9 ? 'S' : mock.score >= 8 ? 'A' : mock.score >= 6 ? 'B' : 'C'
    const color = mock.score >= 8 ? 'text-emerald-600' : mock.score >= 5 ? 'text-amber-500' : 'text-red-500'
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">総合スコア</div>
        <div className={`text-8xl font-black ${color}`}>{mock.score}<span className="text-2xl text-slate-400 font-normal">/10</span></div>
        <div className={`text-5xl font-black ${color}`}>{grade}</div>
        <p className="text-sm text-slate-500 text-center px-4 mt-2">{mock.feedback_good}</p>
      </div>
    )
  }

  function QuestionCard({ index, side }: { index: number; side: 'front' | 'back' }) {
    const q = mock.questions[index]
    const isFront = side === 'front'
    const scoreColor = q.score >= 8 ? 'text-emerald-600' : q.score >= 6 ? 'text-amber-500' : 'text-red-500'
    return (
      <div className={`flex flex-col h-full ${isFront ? 'bg-white' : 'bg-indigo-50'}`}>
        <div className="flex items-center justify-between px-5 py-3 border-b">
          <span className="font-bold text-sm">{q.number}</span>
          <div className="flex items-center gap-2">
            <span className={`text-sm font-bold ${scoreColor}`}>{q.score}/10</span>
            <span className="text-xs text-slate-400">{isFront ? '問題' : '解説'}</span>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {isFront ? (
            <>
              <div>
                <div className="text-xs font-semibold text-slate-400 mb-1.5">自分の解答</div>
                <p className="text-sm text-slate-700 leading-relaxed">{q.user_answer}</p>
              </div>
              <div className="border-t pt-3 text-xs text-slate-400 text-center">→ 次へ進むと模範解答・フィードバックを表示</div>
            </>
          ) : (
            <>
              <div>
                <div className="text-xs font-semibold text-indigo-500 mb-1.5">模範解答</div>
                <p className="text-sm text-slate-700 leading-relaxed">{q.model_answer}</p>
              </div>
              <div className="bg-emerald-50 rounded-xl px-4 py-3">
                <div className="text-xs font-semibold text-emerald-600 mb-1">✅ 良い点</div>
                <p className="text-xs text-emerald-800 leading-relaxed">{q.feedback_good}</p>
              </div>
              <div className="bg-amber-50 rounded-xl px-4 py-3">
                <div className="text-xs font-semibold text-amber-600 mb-1">💡 改善点</div>
                <p className="text-xs text-amber-800 leading-relaxed">{q.feedback_improve}</p>
              </div>
            </>
          )}
        </div>
      </div>
    )
  }

  function TagsCard() {
    return (
      <div className="flex flex-col h-full px-5 py-6 gap-5">
        <div>
          <div className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3">苦手タグ</div>
          <div className="flex flex-wrap gap-2">
            {mock.weak_tags.map(t => (
              <span key={t} className="bg-slate-100 text-slate-600 text-sm px-3 py-1 rounded-full">{t}</span>
            ))}
          </div>
        </div>
        <div>
          <div className="flex items-center gap-1.5 mb-3">
            <BookMarked size={13} className="text-indigo-400" />
            <span className="text-xs font-semibold text-indigo-500 uppercase tracking-wide">単語帳</span>
          </div>
          <div className="space-y-2.5">
            {mock.flashcards.map(c => (
              <div key={c.term} className="flex gap-3 items-start">
                <span className="text-sm font-bold text-indigo-600 shrink-0 w-20">{c.term}</span>
                <span className="text-sm text-slate-500 leading-relaxed">{c.definition}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-auto text-center">
          <button onClick={() => setPos(0)} className="flex items-center gap-1.5 mx-auto text-xs text-slate-400 hover:text-slate-600">
            <RotateCcw size={12} />最初からやり直す
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-sm">
        <div className="flex items-center justify-between mb-4">
          <Link href="/demo" className="text-xs text-slate-400 hover:text-slate-600">← デモ一覧</Link>
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">C: カードめくり型</span>
        </div>

        {/* カード本体 */}
        <div className="bg-white rounded-2xl shadow-lg border overflow-hidden" style={{ height: 420 }}>
          {card.type === 'score' && <ScoreCard />}
          {card.type === 'question' && <QuestionCard index={card.index} side={card.side} />}
          {card.type === 'tags' && <TagsCard />}
        </div>

        {/* ナビゲーション */}
        <div className="flex items-center justify-between mt-4 px-1">
          <button
            onClick={() => setPos(p => p - 1)}
            disabled={isFirst}
            className="flex items-center gap-1 text-sm text-slate-500 disabled:opacity-30 hover:text-slate-800 transition-colors"
          >
            <ChevronLeft size={16} />前へ
          </button>
          <span className="text-xs text-slate-400">{pos + 1} / {cards.length}</span>
          <button
            onClick={() => setPos(p => p + 1)}
            disabled={isLast}
            className="flex items-center gap-1 text-sm text-slate-500 disabled:opacity-30 hover:text-slate-800 transition-colors"
          >
            次へ<ChevronRight size={16} />
          </button>
        </div>

        {/* ドットインジケーター */}
        <div className="flex justify-center gap-1.5 mt-3">
          {cards.map((_, i) => (
            <button
              key={i}
              onClick={() => setPos(i)}
              className={`rounded-full transition-all ${i === pos ? 'w-4 h-2 bg-indigo-500' : 'w-2 h-2 bg-slate-300'}`}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
