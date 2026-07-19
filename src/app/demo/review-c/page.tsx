'use client'

import { useState } from 'react'
import { mockExercises, MockExercise } from '../_mock_review'
import { CheckCircle2, AlertCircle, ChevronDown, ChevronUp, Star } from 'lucide-react'
import Link from 'next/link'

type Level = 'green' | 'yellow' | 'red' | null
type LevelMap = Record<string, Level>

const LEVELS: { value: Exclude<Level, null>; label: string; color: string; bg: string; dot: string }[] = [
  { value: 'green', label: '理解できた', color: 'text-emerald-600', bg: 'bg-emerald-50 border-emerald-200', dot: 'bg-emerald-500' },
  { value: 'yellow', label: '要復習', color: 'text-amber-600', bg: 'bg-amber-50 border-amber-200', dot: 'bg-amber-400' },
  { value: 'red', label: '苦手', color: 'text-red-600', bg: 'bg-red-50 border-red-200', dot: 'bg-red-500' },
]

function LevelPicker({ current, onChange }: { current: Level; onChange: (l: Level) => void }) {
  return (
    <div className="flex gap-1.5">
      {LEVELS.map(lv => (
        <button
          key={lv.value}
          onClick={() => onChange(current === lv.value ? null : lv.value)}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-medium transition-all ${
            current === lv.value ? `${lv.bg} ${lv.color} border-current` : 'bg-white border-slate-200 text-slate-400'
          }`}
        >
          <span className={`w-2 h-2 rounded-full ${current === lv.value ? lv.dot : 'bg-slate-300'}`} />
          {lv.label}
        </button>
      ))}
    </div>
  )
}

function ExerciseTimelineCard({
  exercise,
  level,
  onLevel,
}: {
  exercise: MockExercise
  level: Level
  onLevel: (l: Level) => void
}) {
  const [open, setOpen] = useState(false)
  const scoreColor = exercise.score >= 8 ? 'text-emerald-600' : exercise.score >= 6 ? 'text-amber-600' : 'text-red-500'
  const lv = LEVELS.find(l => l.value === level)

  return (
    <div className="flex gap-3">
      {/* タイムライン軸 */}
      <div className="flex flex-col items-center">
        <div className={`w-3 h-3 rounded-full mt-3.5 shrink-0 border-2 border-white shadow ${lv ? lv.dot : 'bg-slate-300'}`} />
        <div className="w-px flex-1 bg-slate-200 mt-1" />
      </div>

      {/* カード */}
      <div className="flex-1 pb-4 min-w-0">
        <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
          <button
            onClick={() => setOpen(o => !o)}
            className="w-full px-4 py-3 flex items-start gap-3 hover:bg-slate-50 transition-colors text-left"
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                <span className="text-xs text-slate-400">{exercise.date}</span>
                <span className="text-xs text-slate-400">·</span>
                <span className="text-xs text-slate-400">{exercise.category}</span>
              </div>
              <p className="text-sm font-medium leading-snug">{exercise.questionPreview}</p>
              {exercise.weakTags.length > 0 && (
                <div className="flex gap-1 mt-1 flex-wrap">
                  {exercise.weakTags.map(t => (
                    <span key={t} className="text-xs bg-red-50 text-red-400 px-1.5 py-0.5 rounded-full">{t}</span>
                  ))}
                </div>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0 pt-0.5">
              <div className={`flex items-center gap-0.5 ${scoreColor}`}>
                <Star size={11} className="fill-current" />
                <span className="text-xs font-bold">{exercise.score}</span>
              </div>
              {open ? <ChevronUp size={14} className="text-slate-400" /> : <ChevronDown size={14} className="text-slate-400" />}
            </div>
          </button>

          {/* 理解度マーカー */}
          <div className="border-t px-4 py-2 bg-slate-50">
            <LevelPicker current={level} onChange={onLevel} />
          </div>

          {/* 展開：添削詳細 */}
          {open && (
            <div className="border-t px-4 py-4 space-y-3">
              <div>
                <div className="text-xs font-semibold text-slate-400 mb-1">自分の解答</div>
                <p className="text-sm text-slate-600 leading-relaxed">{exercise.userAnswer}</p>
              </div>
              <div>
                <div className="text-xs font-semibold text-indigo-500 mb-1">模範解答</div>
                <p className="text-sm text-slate-700 leading-relaxed">{exercise.modelAnswer}</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-emerald-50 rounded-xl px-3 py-2.5">
                  <div className="flex items-center gap-1 mb-1"><CheckCircle2 size={11} className="text-emerald-500" /><span className="text-xs font-semibold text-emerald-600">良い点</span></div>
                  <p className="text-xs text-emerald-800 leading-relaxed">{exercise.feedbackGood}</p>
                </div>
                <div className="bg-amber-50 rounded-xl px-3 py-2.5">
                  <div className="flex items-center gap-1 mb-1"><AlertCircle size={11} className="text-amber-500" /><span className="text-xs font-semibold text-amber-600">改善点</span></div>
                  <p className="text-xs text-amber-800 leading-relaxed">{exercise.feedbackImprove}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function DemoReviewC() {
  const [levels, setLevels] = useState<LevelMap>({})
  const [filterLevel, setFilterLevel] = useState<Level | 'all'>('all')

  function setLevel(id: string, l: Level) {
    setLevels(prev => ({ ...prev, [id]: l }))
  }

  const filtered = filterLevel === 'all'
    ? mockExercises
    : mockExercises.filter(e => levels[e.id] === filterLevel)

  const counts = {
    green: mockExercises.filter(e => levels[e.id] === 'green').length,
    yellow: mockExercises.filter(e => levels[e.id] === 'yellow').length,
    red: mockExercises.filter(e => levels[e.id] === 'red').length,
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="max-w-lg mx-auto space-y-4">
        <div className="flex items-center justify-between">
          <Link href="/demo" className="text-xs text-slate-400 hover:text-slate-600">← デモ一覧</Link>
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">C: タイムライン型</span>
        </div>

        {/* 理解度サマリー */}
        <div className="grid grid-cols-3 gap-2">
          {LEVELS.map(lv => (
            <button
              key={lv.value}
              onClick={() => setFilterLevel(prev => prev === lv.value ? 'all' : lv.value)}
              className={`rounded-xl border px-3 py-3 text-center transition-all ${
                filterLevel === lv.value ? `${lv.bg} ${lv.color}` : 'bg-white border-slate-100 text-slate-500'
              }`}
            >
              <div className="text-xl font-black">{counts[lv.value]}</div>
              <div className="text-xs">{lv.label}</div>
            </button>
          ))}
        </div>

        {/* フィルター状態表示 */}
        {filterLevel !== 'all' && (
          <div className="flex items-center justify-between bg-white border rounded-xl px-4 py-2.5">
            <span className="text-xs text-slate-500">
              「{LEVELS.find(l => l.value === filterLevel)?.label}」で絞り込み中 — {filtered.length}件
            </span>
            <button onClick={() => setFilterLevel('all')} className="text-xs text-indigo-500">解除</button>
          </div>
        )}

        {/* タイムライン */}
        <div>
          {filtered.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-10">該当する演習がありません</p>
          ) : (
            filtered.map(e => (
              <ExerciseTimelineCard
                key={e.id}
                exercise={e}
                level={levels[e.id] ?? null}
                onLevel={l => setLevel(e.id, l)}
              />
            ))
          )}
        </div>
      </div>
    </div>
  )
}
