'use client'

import { useState } from 'react'
import { mockExercises, scoreHistory, topTags, MockExercise } from '../_mock_review'
import { CheckCircle2, AlertCircle, Star, RotateCcw, X, ChevronDown, ChevronUp } from 'lucide-react'
import Link from 'next/link'

type Mark = 'understood' | 'unclear' | null
type SessionState =
  | { phase: 'dashboard' }
  | { phase: 'session'; tag: string | null; exercises: MockExercise[]; index: number; revealed: boolean; results: Record<string, Mark> }
  | { phase: 'complete'; tag: string | null; exercises: MockExercise[]; results: Record<string, Mark> }

// ── グラフ ───────────────────────────────────────────────
const CHART_H = 72

function ScoreChart({ highlightId }: { highlightId: string | null }) {
  const w = 52
  const gap = 8
  const totalW = scoreHistory.length * (w + gap) - gap

  return (
    <div className="overflow-x-auto -mx-1 px-1">
      <svg width={totalW} height={CHART_H + 32} className="block">
        {[5, 10].map(v => {
          const y = CHART_H - (v / 10) * CHART_H
          return <line key={v} x1={0} y1={y} x2={totalW} y2={y} stroke="#f1f5f9" strokeWidth={1} />
        })}
        <polyline
          fill="none" stroke="#6366f1" strokeWidth={2} strokeLinejoin="round"
          points={scoreHistory.map((d, i) => `${i * (w + gap) + w / 2},${CHART_H - (d.score / 10) * CHART_H}`).join(' ')}
        />
        {scoreHistory.map((d, i) => {
          const ex = mockExercises[i]
          const cx = i * (w + gap) + w / 2
          const cy = CHART_H - (d.score / 10) * CHART_H
          const barH = (d.score / 10) * CHART_H
          const color = d.score >= 8 ? '#10b981' : d.score >= 6 ? '#f59e0b' : '#ef4444'
          const active = highlightId === ex.id
          return (
            <g key={d.date}>
              <rect x={i * (w + gap)} y={cy} width={w} height={barH} fill={color} opacity={active ? 0.3 : 0.12} rx={4} />
              <circle cx={cx} cy={cy} r={active ? 6 : 4} fill="#6366f1" opacity={active ? 1 : 0.5} />
              {active && <circle cx={cx} cy={cy} r={9} fill="none" stroke="#6366f1" strokeWidth={2} />}
              <text x={cx} y={CHART_H + 14} textAnchor="middle" fontSize={9} fill="#94a3b8">{d.label}</text>
              <text x={cx} y={cy - 8} textAnchor="middle" fontSize={9} fill="#6366f1" fontWeight={active ? 'bold' : 'normal'}>{d.score}</text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

function TagBars({ onStartSession }: { onStartSession: (tag: string) => void }) {
  const max = topTags[0]?.[1] ?? 1
  return (
    <div className="space-y-2">
      {topTags.map(([tag, count]) => (
        <button
          key={tag}
          onClick={() => onStartSession(tag)}
          className="w-full flex items-center gap-2 group"
        >
          <span className="text-xs w-28 text-right shrink-0 text-slate-500 group-hover:text-indigo-600 transition-colors font-medium">{tag}</span>
          <div className="flex-1 bg-slate-100 rounded-full h-5 overflow-hidden relative">
            <div
              className="h-full rounded-full bg-red-300 group-hover:bg-indigo-400 transition-colors"
              style={{ width: `${(count / max) * 100}%` }}
            />
            <span className="absolute inset-0 flex items-center justify-center text-xs font-semibold text-white opacity-0 group-hover:opacity-100 transition-opacity">
              復習セッション開始 →
            </span>
          </div>
          <span className="text-xs font-bold text-slate-400 w-4 shrink-0">{count}</span>
        </button>
      ))}
      <button
        onClick={() => onStartSession('__all__')}
        className="w-full mt-1 text-xs text-indigo-500 hover:text-indigo-700 text-center py-1.5 border border-dashed border-indigo-200 rounded-lg hover:border-indigo-400 transition-colors"
      >
        全問まとめて復習する
      </button>
    </div>
  )
}

// ── 演習リスト（ダッシュボード下部）───────────────────────
function ExerciseRow({ exercise, highlight }: { exercise: MockExercise; highlight: boolean }) {
  const [open, setOpen] = useState(false)
  const scoreColor = exercise.score >= 8 ? 'text-emerald-600' : exercise.score >= 6 ? 'text-amber-600' : 'text-red-500'
  return (
    <div className={`bg-white rounded-xl border shadow-sm overflow-hidden transition-all ${highlight ? 'ring-2 ring-indigo-400' : ''}`}>
      <button onClick={() => setOpen(o => !o)} className="w-full px-4 py-3 flex items-center gap-3 hover:bg-slate-50 text-left transition-colors">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate">{exercise.questionPreview}</p>
          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
            <span className="text-xs text-slate-400">{exercise.date}</span>
            {exercise.weakTags.map(t => (
              <span key={t} className="text-xs bg-red-50 text-red-400 px-1.5 py-0.5 rounded-full">{t}</span>
            ))}
          </div>
        </div>
        <div className={`flex items-center gap-1 shrink-0 ${scoreColor}`}>
          <Star size={12} className="fill-current" />
          <span className="text-xs font-bold">{exercise.score}</span>
          {open ? <ChevronUp size={14} className="text-slate-400 ml-1" /> : <ChevronDown size={14} className="text-slate-400 ml-1" />}
        </div>
      </button>
      {open && (
        <div className="border-t px-4 py-3 space-y-2.5">
          <div>
            <div className="text-xs font-semibold text-slate-400 mb-1">自分の解答</div>
            <p className="text-sm text-slate-600 leading-relaxed">{exercise.userAnswer}</p>
          </div>
          <div>
            <div className="text-xs font-semibold text-indigo-500 mb-1">模範解答</div>
            <p className="text-sm text-slate-700 leading-relaxed">{exercise.modelAnswer}</p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-emerald-50 rounded-xl px-3 py-2">
              <div className="flex items-center gap-1 mb-1"><CheckCircle2 size={10} className="text-emerald-500" /><span className="text-xs font-semibold text-emerald-600">良い点</span></div>
              <p className="text-xs text-emerald-800 leading-relaxed">{exercise.feedbackGood}</p>
            </div>
            <div className="bg-amber-50 rounded-xl px-3 py-2">
              <div className="flex items-center gap-1 mb-1"><AlertCircle size={10} className="text-amber-500" /><span className="text-xs font-semibold text-amber-600">改善点</span></div>
              <p className="text-xs text-amber-800 leading-relaxed">{exercise.feedbackImprove}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── ダッシュボード ─────────────────────────────────────────
function Dashboard({ onStartSession }: { onStartSession: (tag: string | null) => void }) {
  const avg = Math.round(mockExercises.reduce((a, e) => a + e.score, 0) / mockExercises.length * 10) / 10
  return (
    <div className="space-y-4">
      {/* サマリー */}
      <div className="grid grid-cols-3 gap-2">
        <div className="bg-white rounded-xl border shadow-sm px-3 py-3 text-center">
          <div className="text-xl font-black text-indigo-600">{mockExercises.length}</div>
          <div className="text-xs text-slate-400">総演習数</div>
        </div>
        <div className="bg-white rounded-xl border shadow-sm px-3 py-3 text-center">
          <div className="text-xl font-black text-amber-500">{avg}</div>
          <div className="text-xs text-slate-400">平均スコア</div>
        </div>
        <div className="bg-white rounded-xl border shadow-sm px-3 py-3 text-center">
          <div className="text-xl font-black text-red-500">{topTags.length}</div>
          <div className="text-xs text-slate-400">苦手タグ数</div>
        </div>
      </div>

      {/* スコア推移 */}
      <div className="bg-white rounded-xl border shadow-sm px-4 py-4">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">スコア推移</p>
        <ScoreChart highlightId={null} />
      </div>

      {/* 苦手タグ → セッション起動 */}
      <div className="bg-white rounded-xl border shadow-sm px-4 py-4">
        <div className="flex items-center justify-between mb-1">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">苦手タグ</p>
          <span className="text-xs text-slate-400">タップで復習セッション開始</span>
        </div>
        <p className="text-xs text-slate-400 mb-3">棒をタップするとそのタグの問題だけで復習できます</p>
        <TagBars onStartSession={tag => onStartSession(tag === '__all__' ? null : tag)} />
      </div>

      {/* 演習一覧 */}
      <div className="space-y-2">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">演習一覧</p>
        {mockExercises.map(e => <ExerciseRow key={e.id} exercise={e} highlight={false} />)}
      </div>
    </div>
  )
}

// ── 復習セッション ─────────────────────────────────────────
function Session({
  state,
  onReveal,
  onMark,
  onExit,
}: {
  state: Extract<SessionState, { phase: 'session' }>
  onReveal: () => void
  onMark: (m: Mark) => void
  onExit: () => void
}) {
  const { tag, exercises, index, revealed } = state
  const current = exercises[index]
  const progress = index / exercises.length

  return (
    <div className="space-y-4">
      {/* セッションヘッダー */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-slate-400">復習セッション</p>
          <p className="text-sm font-bold">{tag ?? '全問'}</p>
        </div>
        <button onClick={onExit} className="w-8 h-8 rounded-full bg-white border flex items-center justify-center hover:bg-slate-50 shadow-sm">
          <X size={14} className="text-slate-400" />
        </button>
      </div>

      {/* プログレス */}
      <div className="flex items-center gap-3">
        <div className="flex-1 bg-slate-200 rounded-full h-1.5 overflow-hidden">
          <div className="bg-indigo-500 h-full rounded-full transition-all duration-300" style={{ width: `${progress * 100}%` }} />
        </div>
        <span className="text-xs text-slate-400 shrink-0 font-medium">{index + 1} / {exercises.length}</span>
      </div>

      {/* 問題カード */}
      <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
        <div className="px-5 py-5">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs text-slate-400">{current.category}</span>
            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${current.score >= 8 ? 'bg-emerald-100 text-emerald-700' : current.score >= 6 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>
              前回 {current.score}/10
            </span>
          </div>
          <p className="text-sm font-semibold text-slate-700 leading-relaxed mb-4">{current.questionPreview}</p>
          <div className="bg-slate-50 rounded-xl px-4 py-3">
            <div className="text-xs font-semibold text-slate-400 mb-1">前回の自分の解答</div>
            <p className="text-sm text-slate-600 leading-relaxed">{current.userAnswer}</p>
          </div>
        </div>

        {!revealed ? (
          <div className="px-5 pb-5">
            <button
              onClick={onReveal}
              className="w-full bg-indigo-600 text-white rounded-xl py-3.5 text-sm font-semibold hover:bg-indigo-700 transition-colors"
            >
              模範解答を見る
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
                <div className="flex items-center gap-1 mb-1"><CheckCircle2 size={11} className="text-emerald-500" /><span className="text-xs font-semibold text-emerald-600">良い点</span></div>
                <p className="text-xs text-emerald-800 leading-relaxed">{current.feedbackGood}</p>
              </div>
              <div className="bg-amber-50 rounded-xl px-3 py-2.5">
                <div className="flex items-center gap-1 mb-1"><AlertCircle size={11} className="text-amber-500" /><span className="text-xs font-semibold text-amber-600">改善点</span></div>
                <p className="text-xs text-amber-800 leading-relaxed">{current.feedbackImprove}</p>
              </div>
            </div>
            <div>
              <p className="text-xs text-center text-slate-400 font-medium mb-2">この問題の理解度は？</p>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => onMark('understood')} className="bg-emerald-500 text-white rounded-xl py-3 text-sm font-semibold hover:bg-emerald-600 transition-colors">
                  ✅ 理解できた
                </button>
                <button onClick={() => onMark('unclear')} className="bg-red-100 text-red-600 rounded-xl py-3 text-sm font-semibold hover:bg-red-200 transition-colors">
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

// ── 完了画面 ──────────────────────────────────────────────
function Complete({
  state,
  onRestart,
  onBack,
}: {
  state: Extract<SessionState, { phase: 'complete' }>
  onRestart: () => void
  onBack: () => void
}) {
  const { exercises, results, tag } = state
  const understood = exercises.filter(e => results[e.id] === 'understood')
  const unclear = exercises.filter(e => results[e.id] === 'unclear')

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border shadow-sm px-5 py-6 text-center">
        <div className="text-4xl mb-3">{unclear.length === 0 ? '🎉' : '📚'}</div>
        <p className="text-xs text-slate-400 mb-1">{tag ?? '全問'} — セッション完了</p>
        <h2 className="text-lg font-bold mb-4">{exercises.length}問を復習しました</h2>
        <div className="flex justify-center gap-8">
          <div>
            <div className="text-3xl font-black text-emerald-600">{understood.length}</div>
            <div className="text-xs text-slate-400 mt-0.5">理解できた</div>
          </div>
          <div className="w-px bg-slate-100" />
          <div>
            <div className="text-3xl font-black text-red-500">{unclear.length}</div>
            <div className="text-xs text-slate-400 mt-0.5">まだ曖昧</div>
          </div>
        </div>
      </div>

      {unclear.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">もう一度確認したい問題</p>
          {unclear.map(e => (
            <div key={e.id} className="bg-white rounded-xl border px-4 py-3 flex items-start gap-3">
              <div className="w-2 h-2 rounded-full bg-red-400 shrink-0 mt-1.5" />
              <div className="min-w-0">
                <p className="text-sm font-medium">{e.questionPreview}</p>
                <div className="flex gap-1 mt-1 flex-wrap">
                  {e.weakTags.map(t => (
                    <span key={t} className="text-xs bg-red-50 text-red-400 px-1.5 py-0.5 rounded-full">{t}</span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <button onClick={onRestart} className="flex items-center justify-center gap-1.5 py-3 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors">
          <RotateCcw size={14} />もう一度
        </button>
        <button onClick={onBack} className="py-3 rounded-xl border text-sm text-slate-500 hover:bg-slate-50 transition-colors">
          ダッシュボードへ
        </button>
      </div>
    </div>
  )
}

// ── メイン ────────────────────────────────────────────────
export default function DemoReviewAB() {
  const [state, setState] = useState<SessionState>({ phase: 'dashboard' })

  function startSession(tag: string | null) {
    const exercises = tag ? mockExercises.filter(e => e.weakTags.includes(tag)) : mockExercises
    setState({ phase: 'session', tag, exercises, index: 0, revealed: false, results: {} })
  }

  function reveal() {
    if (state.phase !== 'session') return
    setState({ ...state, revealed: true })
  }

  function mark(m: Mark) {
    if (state.phase !== 'session') return
    const results = { ...state.results, [state.exercises[state.index].id]: m }
    if (state.index + 1 >= state.exercises.length) {
      setState({ phase: 'complete', tag: state.tag, exercises: state.exercises, results })
    } else {
      setState({ ...state, index: state.index + 1, revealed: false, results })
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="max-w-lg mx-auto">
        <div className="flex items-center justify-between mb-5">
          <Link href="/demo" className="text-xs text-slate-400 hover:text-slate-600">← デモ一覧</Link>
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">B+A: ダッシュボード＋セッション型</span>
        </div>

        {state.phase === 'dashboard' && <Dashboard onStartSession={startSession} />}
        {state.phase === 'session' && (
          <Session
            state={state}
            onReveal={reveal}
            onMark={mark}
            onExit={() => setState({ phase: 'dashboard' })}
          />
        )}
        {state.phase === 'complete' && (
          <Complete
            state={state}
            onRestart={() => startSession(state.phase === 'complete' ? state.tag : null)}
            onBack={() => setState({ phase: 'dashboard' })}
          />
        )}
      </div>
    </div>
  )
}
