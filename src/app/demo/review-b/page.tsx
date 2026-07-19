'use client'

import { useState } from 'react'
import { mockExercises, scoreHistory, topTags, MockExercise } from '../_mock_review'
import { CheckCircle2, AlertCircle, ChevronDown, ChevronUp, Star } from 'lucide-react'
import Link from 'next/link'

const MAX_SCORE = 10
const CHART_H = 80

function ScoreChart({ selected, onSelect }: { selected: string | null; onSelect: (id: string) => void }) {
  const w = 52
  const gap = 8
  const totalW = scoreHistory.length * (w + gap) - gap

  return (
    <div className="overflow-x-auto">
      <svg width={totalW} height={CHART_H + 36} className="block">
        {/* グリッド線 */}
        {[0, 5, 10].map(v => {
          const y = CHART_H - (v / MAX_SCORE) * CHART_H
          return (
            <g key={v}>
              <line x1={0} y1={y} x2={totalW} y2={y} stroke="#f1f5f9" strokeWidth={1} />
              <text x={0} y={y - 2} fontSize={8} fill="#94a3b8">{v}</text>
            </g>
          )
        })}

        {/* 折れ線 */}
        <polyline
          fill="none"
          stroke="#6366f1"
          strokeWidth={2}
          strokeLinejoin="round"
          points={scoreHistory.map((d, i) => {
            const x = i * (w + gap) + w / 2
            const y = CHART_H - (d.score / MAX_SCORE) * CHART_H
            return `${x},${y}`
          }).join(' ')}
        />

        {/* 各バー・ドット */}
        {scoreHistory.map((d, i) => {
          const x = i * (w + gap)
          const barH = (d.score / MAX_SCORE) * CHART_H
          const cx = x + w / 2
          const cy = CHART_H - barH
          const ex = mockExercises[i]
          const isSelected = selected === ex.id
          const barColor = d.score >= 8 ? '#10b981' : d.score >= 6 ? '#f59e0b' : '#ef4444'

          return (
            <g key={d.date} onClick={() => onSelect(ex.id)} style={{ cursor: 'pointer' }}>
              <rect x={x} y={cy} width={w} height={barH} fill={barColor} opacity={isSelected ? 0.9 : 0.2} rx={4} />
              <circle cx={cx} cy={cy} r={isSelected ? 6 : 4} fill={isSelected ? '#6366f1' : '#6366f1'} opacity={isSelected ? 1 : 0.6} />
              {isSelected && <circle cx={cx} cy={cy} r={9} fill="none" stroke="#6366f1" strokeWidth={2} />}
              <text x={cx} y={CHART_H + 14} textAnchor="middle" fontSize={9} fill="#94a3b8">{d.label}</text>
              <text x={cx} y={cy - 8} textAnchor="middle" fontSize={9} fill="#6366f1" fontWeight="bold">{d.score}</text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

function TagChart({ selectedTag, onSelect }: { selectedTag: string | null; onSelect: (tag: string | null) => void }) {
  const max = topTags[0]?.[1] ?? 1
  return (
    <div className="space-y-1.5">
      {topTags.map(([tag, count]) => {
        const active = selectedTag === tag
        return (
          <button
            key={tag}
            onClick={() => onSelect(active ? null : tag)}
            className="w-full flex items-center gap-2 group"
          >
            <span className={`text-xs w-28 text-right shrink-0 font-medium transition-colors ${active ? 'text-indigo-600' : 'text-slate-500'}`}>{tag}</span>
            <div className="flex-1 bg-slate-100 rounded-full h-4 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${active ? 'bg-indigo-500' : 'bg-slate-300 group-hover:bg-indigo-300'}`}
                style={{ width: `${(count / max) * 100}%` }}
              />
            </div>
            <span className={`text-xs font-bold w-4 shrink-0 ${active ? 'text-indigo-600' : 'text-slate-400'}`}>{count}</span>
          </button>
        )
      })}
    </div>
  )
}

function ExerciseCard({ exercise }: { exercise: MockExercise }) {
  const [open, setOpen] = useState(false)
  const scoreColor = exercise.score >= 8 ? 'text-emerald-600' : exercise.score >= 6 ? 'text-amber-600' : 'text-red-500'

  return (
    <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full px-4 py-3 flex items-center gap-3 hover:bg-slate-50 transition-colors text-left"
      >
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate">{exercise.questionPreview}</p>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-xs text-muted-foreground">{exercise.date}</span>
            <span className="text-xs text-slate-400">{exercise.category}</span>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className={`flex items-center gap-0.5 ${scoreColor}`}>
            <Star size={12} className="fill-current" />
            <span className="text-xs font-bold">{exercise.score}</span>
          </div>
          {open ? <ChevronUp size={15} className="text-slate-400" /> : <ChevronDown size={15} className="text-slate-400" />}
        </div>
      </button>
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
          {exercise.weakTags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {exercise.weakTags.map(t => (
                <span key={t} className="bg-red-50 text-red-500 text-xs px-2 py-0.5 rounded-full">{t}</span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default function DemoReviewB() {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [selectedTag, setSelectedTag] = useState<string | null>(null)

  const avg = Math.round(mockExercises.reduce((a, e) => a + e.score, 0) / mockExercises.length * 10) / 10

  const filtered = mockExercises.filter(e => {
    if (selectedId && e.id !== selectedId) return false
    if (selectedTag && !e.weakTags.includes(selectedTag)) return false
    return true
  })

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="max-w-lg mx-auto space-y-5">
        <div className="flex items-center justify-between">
          <Link href="/demo" className="text-xs text-slate-400 hover:text-slate-600">← デモ一覧</Link>
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">B: ダッシュボード型</span>
        </div>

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

        {/* スコア推移グラフ */}
        <div className="bg-white rounded-xl border shadow-sm px-4 py-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">スコア推移</span>
            {selectedId && (
              <button onClick={() => setSelectedId(null)} className="text-xs text-indigo-500 hover:text-indigo-700">絞り込み解除</button>
            )}
          </div>
          <ScoreChart selected={selectedId} onSelect={id => setSelectedId(prev => prev === id ? null : id)} />
          <p className="text-xs text-slate-400 mt-2 text-center">バーをタップすると該当演習を表示</p>
        </div>

        {/* 苦手タグ分布 */}
        <div className="bg-white rounded-xl border shadow-sm px-4 py-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">苦手タグ頻度</span>
            {selectedTag && (
              <button onClick={() => setSelectedTag(null)} className="text-xs text-indigo-500 hover:text-indigo-700">絞り込み解除</button>
            )}
          </div>
          <TagChart selectedTag={selectedTag} onSelect={setSelectedTag} />
          <p className="text-xs text-slate-400 mt-2 text-center">バーをタップすると該当演習を絞り込み</p>
        </div>

        {/* 演習一覧 */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
              演習一覧 {(selectedId || selectedTag) ? `（${filtered.length}件）` : ''}
            </span>
          </div>
          {filtered.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-6">該当する演習がありません</p>
          ) : (
            filtered.map(e => <ExerciseCard key={e.id} exercise={e} />)
          )}
        </div>
      </div>
    </div>
  )
}
