'use client'

import { useState } from 'react'
import { FeedbackView } from './FeedbackView'
import { Exercise, ClaudeFeedback } from '@/types'
import { Star, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react'

interface Props {
  exercises: Exercise[]
}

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

export function ExerciseReviewList({ exercises }: Props) {
  const [selectedTag, setSelectedTag] = useState<string | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const tagFreq = exercises
    .flatMap(e => e.weak_tags ?? [])
    .reduce((acc, tag) => { acc[tag] = (acc[tag] ?? 0) + 1; return acc }, {} as Record<string, number>)

  const topTags = Object.entries(tagFreq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 7)

  const filtered = selectedTag
    ? exercises.filter(e => (e.weak_tags ?? []).includes(selectedTag))
    : exercises

  if (exercises.length === 0) {
    return (
      <p className="text-sm text-muted-foreground text-center py-10">まだ演習がありません</p>
    )
  }

  return (
    <div className="space-y-4">
      {/* 苦手タグ分析 */}
      {topTags.length > 0 && (
        <div className="bg-white rounded-xl border shadow-sm px-4 py-3">
          <div className="flex items-center gap-1.5 mb-2.5">
            <AlertCircle size={13} className="text-slate-400" />
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">よく間違えるポイント</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {topTags.map(([tag, count]) => {
              const active = selectedTag === tag
              return (
                <button
                  key={tag}
                  onClick={() => setSelectedTag(active ? null : tag)}
                  className={`flex items-center gap-1 text-xs px-2.5 py-1 rounded-full border transition-colors ${
                    active
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-indigo-300'
                  }`}
                >
                  {tag}
                  <span className={`font-bold ${active ? 'text-indigo-200' : 'text-slate-400'}`}>×{count}</span>
                </button>
              )
            })}
          </div>
          {selectedTag && (
            <p className="text-xs text-indigo-600 mt-2">
              「{selectedTag}」を含む演習 {filtered.length}件を表示中
            </p>
          )}
        </div>
      )}

      {/* 演習リスト */}
      <div className="space-y-2">
        {filtered.map(exercise => {
          const isOpen = expandedId === exercise.id
          const scoreColor = (exercise.score ?? 0) >= 8
            ? 'text-emerald-600'
            : (exercise.score ?? 0) >= 6
            ? 'text-amber-600'
            : 'text-red-500'

          return (
            <div key={exercise.id} className="bg-white rounded-xl border shadow-sm overflow-hidden">
              {/* カードヘッダー */}
              <button
                className="w-full px-4 py-3 flex items-center gap-3 hover:bg-slate-50 transition-colors text-left"
                onClick={() => setExpandedId(isOpen ? null : exercise.id)}
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">
                    {exercise.question_text?.slice(0, 55) ?? '（画像問題）'}
                  </p>
                  <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                    <span className="text-xs text-muted-foreground">
                      {new Date(exercise.created_at).toLocaleDateString('ja-JP')}
                    </span>
                    {(exercise.weak_tags ?? []).map(tag => (
                      <span key={tag} className="text-xs bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded-full">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {exercise.score != null && (
                    <div className={`flex items-center gap-0.5 ${scoreColor}`}>
                      <Star size={12} className="fill-current" />
                      <span className="text-xs font-bold">{exercise.score}</span>
                    </div>
                  )}
                  {isOpen ? <ChevronUp size={15} className="text-slate-400" /> : <ChevronDown size={15} className="text-slate-400" />}
                </div>
              </button>

              {/* 展開：添削結果 */}
              {isOpen && (
                <div className="border-t px-4 py-4">
                  {exercise.question_text && (
                    <div className="mb-4">
                      <div className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1">問題</div>
                      <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap">{exercise.question_text}</p>
                    </div>
                  )}
                  <FeedbackView
                    userAnswer={exercise.answer_text || '（画像で提出）'}
                    feedback={toFeedback(exercise)}
                  />
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
