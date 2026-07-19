'use client'

import { useState } from 'react'
import { Exercise, ClaudeFeedback } from '@/types'
import { FeedbackView } from './FeedbackView'
import { CheckCircle2, AlertCircle, Star, RotateCcw, X, ChevronDown, ChevronUp } from 'lucide-react'

// ── 型 ──────────────────────────────────────────────────────
type Mark = 'understood' | 'unclear' | null
type SessionState =
  | { phase: 'dashboard' }
  | { phase: 'session'; tag: string | null; exercises: Exercise[]; index: number; revealed: boolean; results: Record<string, Mark> }
  | { phase: 'complete'; tag: string | null; exercises: Exercise[]; results: Record<string, Mark> }

// ── ユーティリティ ──────────────────────────────────────────
function toFeedback(e: Exercise): ClaudeFeedback {
  return {
    model_answer: e.model_answer ?? '',
    feedback_good: e.feedback_good ?? '',
    feedback_improve: e.feedback_improve ?? '',
    weak_tags: e.weak_tags ?? [],
    score: e.score ?? 0,
    flashcards: [],
    questions: e.questions_feedback ?? [],
  }
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('ja-JP', { month: '2-digit', day: '2-digit' })
}

function ScoreBadge({ score }: { score: number }) {
  const cls = score >= 8 ? 'bg-emerald-100 text-emerald-700' : score >= 6 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'
  return <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${cls}`}>{score}/10</span>
}

// ── スコア折れ線グラフ ───────────────────────────────────────
const CHART_H = 72

function ScoreChart({ exercises }: { exercises: Exercise[] }) {
  const history = [...exercises].reverse() // 古い順
  const w = 52, gap = 8
  const totalW = history.length * (w + gap) - gap
  if (history.length === 0) return null

  return (
    <div className="overflow-x-auto -mx-1 px-1">
      <svg width={Math.max(totalW, 1)} height={CHART_H + 32} className="block">
        {[5, 10].map(v => (
          <line key={v} x1={0} y1={CHART_H - (v / 10) * CHART_H} x2={totalW} y2={CHART_H - (v / 10) * CHART_H} stroke="#f1f5f9" strokeWidth={1} />
        ))}
        {history.length > 1 && (
          <polyline
            fill="none" stroke="#6366f1" strokeWidth={2} strokeLinejoin="round"
            points={history.map((e, i) => `${i * (w + gap) + w / 2},${CHART_H - ((e.score ?? 0) / 10) * CHART_H}`).join(' ')}
          />
        )}
        {history.map((e, i) => {
          const score = e.score ?? 0
          const cx = i * (w + gap) + w / 2
          const cy = CHART_H - (score / 10) * CHART_H
          const color = score >= 8 ? '#10b981' : score >= 6 ? '#f59e0b' : '#ef4444'
          return (
            <g key={e.id}>
              <rect x={i * (w + gap)} y={cy} width={w} height={(score / 10) * CHART_H} fill={color} opacity={0.15} rx={4} />
              <circle cx={cx} cy={cy} r={4} fill="#6366f1" opacity={0.6} />
              <text x={cx} y={CHART_H + 14} textAnchor="middle" fontSize={9} fill="#94a3b8">{formatDate(e.created_at)}</text>
              <text x={cx} y={cy - 8} textAnchor="middle" fontSize={9} fill="#6366f1">{score}</text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

// ── 苦手タグ棒グラフ ─────────────────────────────────────────
function TagBars({ topTags, onStartSession }: { topTags: [string, number][]; onStartSession: (tag: string | null) => void }) {
  const max = topTags[0]?.[1] ?? 1
  if (topTags.length === 0) return <p className="text-xs text-slate-400">苦手タグはまだありません</p>

  return (
    <div className="space-y-2">
      {topTags.map(([tag, count]) => (
        <button key={tag} onClick={() => onStartSession(tag)} className="w-full flex items-center gap-2 group">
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
        onClick={() => onStartSession(null)}
        className="w-full mt-1 text-xs text-indigo-500 hover:text-indigo-700 text-center py-1.5 border border-dashed border-indigo-200 rounded-lg hover:border-indigo-400 transition-colors"
      >
        全問まとめて復習する
      </button>
    </div>
  )
}

// ── 演習カード（インライン展開）──────────────────────────────
function ExerciseRow({ exercise }: { exercise: Exercise }) {
  const [open, setOpen] = useState(false)
  const score = exercise.score ?? 0
  const scoreColor = score >= 8 ? 'text-emerald-600' : score >= 6 ? 'text-amber-600' : 'text-red-500'

  return (
    <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
      <button onClick={() => setOpen(o => !o)} className="w-full px-4 py-3 flex items-center gap-3 hover:bg-slate-50 text-left transition-colors">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate">{exercise.question_text?.slice(0, 55) ?? '（画像問題）'}</p>
          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
            <span className="text-xs text-slate-400">{formatDate(exercise.created_at)}</span>
            {(exercise.weak_tags ?? []).map(t => (
              <span key={t} className="text-xs bg-red-50 text-red-400 px-1.5 py-0.5 rounded-full">{t}</span>
            ))}
          </div>
        </div>
        <div className={`flex items-center gap-1 shrink-0 ${scoreColor}`}>
          <Star size={12} className="fill-current" />
          <span className="text-xs font-bold">{score}</span>
          {open ? <ChevronUp size={14} className="text-slate-400 ml-1" /> : <ChevronDown size={14} className="text-slate-400 ml-1" />}
        </div>
      </button>
      {open && (
        <div className="border-t px-4 py-4 space-y-3">
          {exercise.question_text && (
            <div>
              <div className="text-xs font-semibold text-slate-400 mb-1">問題</div>
              <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap">{exercise.question_text}</p>
            </div>
          )}
          <FeedbackView userAnswer={exercise.answer_text || '（画像で提出）'} feedback={toFeedback(exercise)} />
        </div>
      )}
    </div>
  )
}

// ── ダッシュボード ───────────────────────────────────────────
function Dashboard({ exercises, topTags, onStartSession }: {
  exercises: Exercise[]
  topTags: [string, number][]
  onStartSession: (tag: string | null) => void
}) {
  const scored = exercises.filter(e => e.score)
  const avg = scored.length
    ? Math.round(scored.reduce((a, e) => a + (e.score ?? 0), 0) / scored.length * 10) / 10
    : 0

  return (
    <div className="space-y-4">
      {/* サマリー */}
      <div className="grid grid-cols-3 gap-2">
        <div className="bg-white rounded-xl border shadow-sm px-3 py-3 text-center">
          <div className="text-xl font-black text-indigo-600">{exercises.length}</div>
          <div className="text-xs text-slate-400">総演習数</div>
        </div>
        <div className="bg-white rounded-xl border shadow-sm px-3 py-3 text-center">
          <div className="text-xl font-black text-amber-500">{avg || '—'}</div>
          <div className="text-xs text-slate-400">平均スコア</div>
        </div>
        <div className="bg-white rounded-xl border shadow-sm px-3 py-3 text-center">
          <div className="text-xl font-black text-red-500">{topTags.length}</div>
          <div className="text-xs text-slate-400">苦手タグ数</div>
        </div>
      </div>

      {/* スコア推移 */}
      {exercises.length > 0 && (
        <div className="bg-white rounded-xl border shadow-sm px-4 py-4">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">スコア推移</p>
          <ScoreChart exercises={exercises} />
        </div>
      )}

      {/* 苦手タグ → セッション */}
      <div className="bg-white rounded-xl border shadow-sm px-4 py-4">
        <div className="mb-3">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">苦手タグ</p>
          <p className="text-xs text-slate-400 mt-0.5">棒をタップするとそのタグの問題で復習セッションを開始します</p>
        </div>
        <TagBars topTags={topTags} onStartSession={onStartSession} />
      </div>

      {/* 演習一覧 */}
      {exercises.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">演習一覧</p>
          {exercises.map(e => <ExerciseRow key={e.id} exercise={e} />)}
        </div>
      )}

      {exercises.length === 0 && (
        <p className="text-sm text-slate-400 text-center py-10">まだ演習がありません</p>
      )}
    </div>
  )
}

// ── 復習セッション ───────────────────────────────────────────
function Session({ state, onReveal, onMark, onExit }: {
  state: Extract<SessionState, { phase: 'session' }>
  onReveal: () => void
  onMark: (m: Mark) => void
  onExit: () => void
}) {
  const { tag, exercises, index, revealed } = state
  const current = exercises[index]
  const score = current.score ?? 0

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-slate-400">復習セッション</p>
          <p className="text-sm font-bold">{tag ?? '全問'}</p>
        </div>
        <button onClick={onExit} className="w-8 h-8 rounded-full bg-white border flex items-center justify-center hover:bg-slate-50 shadow-sm">
          <X size={14} className="text-slate-400" />
        </button>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex-1 bg-slate-200 rounded-full h-1.5 overflow-hidden">
          <div className="bg-indigo-500 h-full rounded-full transition-all duration-300" style={{ width: `${(index / exercises.length) * 100}%` }} />
        </div>
        <span className="text-xs text-slate-400 shrink-0 font-medium">{index + 1} / {exercises.length}</span>
      </div>

      <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
        <div className="px-5 py-5">
          <div className="flex items-center gap-2 mb-2">
            <ScoreBadge score={score} />
            <span className="text-xs text-slate-400">{formatDate(current.created_at)}</span>
          </div>
          <p className="text-sm font-semibold text-slate-700 leading-relaxed mb-4">
            {current.question_text?.slice(0, 120) ?? '（画像問題）'}
          </p>
          <div className="bg-slate-50 rounded-xl px-4 py-3">
            <div className="text-xs font-semibold text-slate-400 mb-1">前回の自分の解答</div>
            <p className="text-sm text-slate-600 leading-relaxed">{current.answer_text || '（画像で提出）'}</p>
          </div>
        </div>

        {!revealed ? (
          <div className="px-5 pb-5">
            <button onClick={onReveal} className="w-full bg-indigo-600 text-white rounded-xl py-3.5 text-sm font-semibold hover:bg-indigo-700 transition-colors">
              模範解答を見る
            </button>
          </div>
        ) : (
          <div className="border-t px-5 py-5 space-y-4">
            <div>
              <div className="text-xs font-semibold text-indigo-500 mb-1.5">模範解答</div>
              <p className="text-sm text-slate-700 leading-relaxed">{current.model_answer}</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-emerald-50 rounded-xl px-3 py-2.5">
                <div className="flex items-center gap-1 mb-1"><CheckCircle2 size={11} className="text-emerald-500" /><span className="text-xs font-semibold text-emerald-600">良い点</span></div>
                <p className="text-xs text-emerald-800 leading-relaxed">{current.feedback_good}</p>
              </div>
              <div className="bg-amber-50 rounded-xl px-3 py-2.5">
                <div className="flex items-center gap-1 mb-1"><AlertCircle size={11} className="text-amber-500" /><span className="text-xs font-semibold text-amber-600">改善点</span></div>
                <p className="text-xs text-amber-800 leading-relaxed">{current.feedback_improve}</p>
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

// ── 完了画面 ────────────────────────────────────────────────
function Complete({ state, onRestart, onBack }: {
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
                <p className="text-sm font-medium leading-snug">{e.question_text?.slice(0, 60) ?? '（画像問題）'}</p>
                <div className="flex gap-1 mt-1 flex-wrap">
                  {(e.weak_tags ?? []).map(t => (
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

// ── メインコンポーネント ──────────────────────────────────────
export function ReviewDashboard({ exercises }: { exercises: Exercise[] }) {
  const [state, setState] = useState<SessionState>({ phase: 'dashboard' })

  const topTags: [string, number][] = Object.entries(
    exercises.flatMap(e => e.weak_tags ?? []).reduce((acc, tag) => {
      acc[tag] = (acc[tag] ?? 0) + 1
      return acc
    }, {} as Record<string, number>)
  ).sort((a, b) => b[1] - a[1]).slice(0, 7)

  function startSession(tag: string | null) {
    const filtered = tag ? exercises.filter(e => (e.weak_tags ?? []).includes(tag)) : exercises
    if (filtered.length === 0) return
    setState({ phase: 'session', tag, exercises: filtered, index: 0, revealed: false, results: {} })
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

  if (state.phase === 'session') {
    return <Session state={state} onReveal={reveal} onMark={mark} onExit={() => setState({ phase: 'dashboard' })} />
  }
  if (state.phase === 'complete') {
    return (
      <Complete
        state={state}
        onRestart={() => startSession(state.tag)}
        onBack={() => setState({ phase: 'dashboard' })}
      />
    )
  }
  return <Dashboard exercises={exercises} topTags={topTags} onStartSession={startSession} />
}
