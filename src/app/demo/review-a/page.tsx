'use client'

import { useState } from 'react'
import { mockExercises, topTags, MockExercise } from '../_mock_review'
import { CheckCircle2, AlertCircle, RotateCcw, ChevronRight, Tag, BookOpen } from 'lucide-react'
import Link from 'next/link'

type Phase = 'tag-select' | 'session' | 'complete'
type Mark = 'understood' | 'unclear' | null

function ScoreBadge({ score }: { score: number }) {
  const cls = score >= 8 ? 'bg-emerald-100 text-emerald-700' : score >= 6 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'
  return <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${cls}`}>{score}/10</span>
}

function TagSelectScreen({ onSelect }: { onSelect: (tag: string | null) => void }) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold mb-1">どの苦手から復習しますか？</h2>
        <p className="text-sm text-slate-500">タグを選ぶとその問題だけで復習セッションが始まります</p>
      </div>

      <div className="space-y-2">
        {topTags.map(([tag, count]) => (
          <button
            key={tag}
            onClick={() => onSelect(tag)}
            className="w-full bg-white border rounded-xl px-4 py-3.5 flex items-center justify-between shadow-sm hover:border-indigo-300 hover:shadow-md transition-all active:scale-[0.98]"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center">
                <Tag size={14} className="text-red-500" />
              </div>
              <div className="text-left">
                <div className="text-sm font-semibold">{tag}</div>
                <div className="text-xs text-slate-400">{count}問で出現</div>
              </div>
            </div>
            <ChevronRight size={16} className="text-slate-400" />
          </button>
        ))}

        <button
          onClick={() => onSelect(null)}
          className="w-full bg-indigo-600 text-white rounded-xl px-4 py-3.5 flex items-center justify-between shadow-sm hover:bg-indigo-700 transition-all active:scale-[0.98]"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
              <BookOpen size={14} className="text-white" />
            </div>
            <div className="text-left">
              <div className="text-sm font-semibold">全問を復習する</div>
              <div className="text-xs text-indigo-200">{mockExercises.length}問</div>
            </div>
          </div>
          <ChevronRight size={16} className="text-white/70" />
        </button>
      </div>
    </div>
  )
}

function SessionScreen({
  exercises,
  onComplete,
}: {
  exercises: MockExercise[]
  onComplete: (results: Record<string, Mark>) => void
}) {
  const [index, setIndex] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [results, setResults] = useState<Record<string, Mark>>({})

  const current = exercises[index]
  const progress = index / exercises.length

  function mark(m: Mark) {
    const next = { ...results, [current.id]: m }
    setResults(next)
    if (index + 1 >= exercises.length) {
      onComplete(next)
    } else {
      setIndex(i => i + 1)
      setRevealed(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* プログレス */}
      <div className="flex items-center gap-3">
        <div className="flex-1 bg-slate-100 rounded-full h-1.5 overflow-hidden">
          <div className="bg-indigo-500 h-full rounded-full transition-all" style={{ width: `${progress * 100}%` }} />
        </div>
        <span className="text-xs text-slate-400 shrink-0">{index + 1} / {exercises.length}</span>
      </div>

      {/* カード */}
      <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
        {/* 問題 */}
        <div className="px-5 py-5">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">{current.category}</span>
            <ScoreBadge score={current.score} />
          </div>
          <p className="text-sm font-semibold text-slate-700 leading-relaxed mb-4">{current.questionPreview}</p>

          <div className="bg-slate-50 rounded-xl px-4 py-3">
            <div className="text-xs font-semibold text-slate-400 mb-1.5">前回の自分の解答</div>
            <p className="text-sm text-slate-600 leading-relaxed">{current.userAnswer}</p>
          </div>
        </div>

        {/* 答えを見る */}
        {!revealed ? (
          <div className="px-5 pb-5">
            <button
              onClick={() => setRevealed(true)}
              className="w-full bg-indigo-600 text-white rounded-xl py-3 text-sm font-semibold hover:bg-indigo-700 transition-colors"
            >
              模範解答・フィードバックを見る
            </button>
          </div>
        ) : (
          <div className="border-t px-5 py-5 space-y-4">
            <div>
              <div className="text-xs font-semibold text-indigo-500 mb-1.5">模範解答</div>
              <p className="text-sm text-slate-700 leading-relaxed">{current.modelAnswer}</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-emerald-50 rounded-xl px-3 py-2.5">
                <div className="flex items-center gap-1 mb-1">
                  <CheckCircle2 size={11} className="text-emerald-500" />
                  <span className="text-xs font-semibold text-emerald-600">良い点</span>
                </div>
                <p className="text-xs text-emerald-800 leading-relaxed">{current.feedbackGood}</p>
              </div>
              <div className="bg-amber-50 rounded-xl px-3 py-2.5">
                <div className="flex items-center gap-1 mb-1">
                  <AlertCircle size={11} className="text-amber-500" />
                  <span className="text-xs font-semibold text-amber-600">改善点</span>
                </div>
                <p className="text-xs text-amber-800 leading-relaxed">{current.feedbackImprove}</p>
              </div>
            </div>

            {/* 理解度ボタン */}
            <div className="space-y-2 pt-1">
              <p className="text-xs text-center text-slate-400 font-medium">この問題の理解度は？</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => mark('understood')}
                  className="bg-emerald-500 text-white rounded-xl py-3 text-sm font-semibold hover:bg-emerald-600 transition-colors"
                >
                  ✅ 理解できた
                </button>
                <button
                  onClick={() => mark('unclear')}
                  className="bg-red-100 text-red-600 rounded-xl py-3 text-sm font-semibold hover:bg-red-200 transition-colors"
                >
                  🔁 まだ曖昧
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function CompleteScreen({
  results,
  exercises,
  onRestart,
}: {
  results: Record<string, Mark>
  exercises: MockExercise[]
  onRestart: () => void
}) {
  const understood = exercises.filter(e => results[e.id] === 'understood')
  const unclear = exercises.filter(e => results[e.id] === 'unclear')

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border shadow-sm px-5 py-6 text-center">
        <div className="text-4xl mb-2">{unclear.length === 0 ? '🎉' : '📚'}</div>
        <h2 className="text-lg font-bold mb-1">セッション完了</h2>
        <p className="text-sm text-slate-500">{exercises.length}問を復習しました</p>
        <div className="flex justify-center gap-6 mt-4">
          <div>
            <div className="text-2xl font-black text-emerald-600">{understood.length}</div>
            <div className="text-xs text-slate-400">理解できた</div>
          </div>
          <div className="w-px bg-slate-100" />
          <div>
            <div className="text-2xl font-black text-red-500">{unclear.length}</div>
            <div className="text-xs text-slate-400">まだ曖昧</div>
          </div>
        </div>
      </div>

      {unclear.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">もう一度確認したい問題</p>
          {unclear.map(e => (
            <div key={e.id} className="bg-white rounded-xl border px-4 py-3 flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-red-400 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm truncate">{e.questionPreview}</p>
                <div className="flex gap-1 mt-0.5 flex-wrap">
                  {e.weakTags.map(t => (
                    <span key={t} className="text-xs bg-red-50 text-red-500 px-1.5 py-0.5 rounded-full">{t}</span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <button
        onClick={onRestart}
        className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border text-sm text-slate-500 hover:bg-slate-50"
      >
        <RotateCcw size={14} />別のタグを復習する
      </button>
    </div>
  )
}

export default function DemoReviewA() {
  const [phase, setPhase] = useState<Phase>('tag-select')
  const [sessionExercises, setSessionExercises] = useState<MockExercise[]>([])
  const [results, setResults] = useState<Record<string, Mark>>({})

  function startSession(tag: string | null) {
    const filtered = tag ? mockExercises.filter(e => e.weakTags.includes(tag)) : mockExercises
    setSessionExercises(filtered)
    setPhase('session')
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="max-w-sm mx-auto">
        <div className="flex items-center justify-between mb-6">
          <Link href="/demo" className="text-xs text-slate-400 hover:text-slate-600">← デモ一覧</Link>
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">A: 復習セッション型</span>
        </div>

        {phase === 'tag-select' && <TagSelectScreen onSelect={startSession} />}
        {phase === 'session' && (
          <SessionScreen
            exercises={sessionExercises}
            onComplete={r => { setResults(r); setPhase('complete') }}
          />
        )}
        {phase === 'complete' && (
          <CompleteScreen
            results={results}
            exercises={sessionExercises}
            onRestart={() => { setPhase('tag-select'); setResults({}) }}
          />
        )}
      </div>
    </div>
  )
}
