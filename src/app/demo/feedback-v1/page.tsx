'use client'

import { useState, useRef } from 'react'
import { englishFeedbackMock as fb } from '../_mock_english_feedback'
import { CheckCircle2, AlertCircle, ChevronDown, ChevronUp, Star, BookMarked, User, BookOpen, ArrowLeft } from 'lucide-react'
import Link from 'next/link'

// ── helpers ────────────────────────────────────────────────
function scoreColor(s: number) {
  return s >= 8 ? 'text-emerald-600' : s >= 5 ? 'text-amber-600' : 'text-red-500'
}
function scoreBg(s: number) {
  return s >= 8 ? 'bg-emerald-100 text-emerald-700' : s >= 5 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-600'
}

const groupI = fb.questions.filter(q => q.number.includes('Ⅰ'))
const groupII = fb.questions.filter(q => q.number.includes('Ⅱ'))
const avgI = Math.round(groupI.reduce((a, q) => a + q.score, 0) / groupI.length)
const avgII = Math.round(groupII.reduce((a, q) => a + q.score, 0) / groupII.length)

// ── Score pill ──────────────────────────────────────────────
function ScorePill({ q, onClick, active }: { q: typeof fb.questions[0]; onClick: () => void; active: boolean }) {
  return (
    <button
      onClick={onClick}
      className={`shrink-0 flex flex-col items-center gap-0.5 px-2.5 py-1.5 rounded-xl border transition-all ${
        active ? 'border-indigo-400 bg-indigo-50 shadow-sm' : 'border-transparent bg-white hover:bg-slate-50'
      }`}
    >
      <span className="text-[10px] text-slate-400 whitespace-nowrap max-w-[52px] truncate">{q.number.replace('問題', '')}</span>
      <span className={`text-xs font-bold ${scoreColor(q.score)}`}>{q.score}</span>
    </button>
  )
}

// ── Question card ───────────────────────────────────────────
function QuestionCard({ q, scrollRef }: { q: typeof fb.questions[0]; scrollRef?: React.RefObject<HTMLDivElement | null> }) {
  const [open, setOpen] = useState(false)
  return (
    <div ref={scrollRef} className="bg-white rounded-2xl border shadow-sm overflow-hidden">
      {/* header */}
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-3 px-4 py-3.5 bg-slate-50 hover:bg-slate-100 transition-colors text-left"
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <span className="text-sm font-bold">{q.number}</span>
            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${scoreBg(q.score)}`}>{q.score}/10</span>
          </div>
          {q.question && (
            <p className="text-xs text-slate-500 truncate">{q.question}</p>
          )}
        </div>
        {open ? <ChevronUp size={16} className="text-slate-400 shrink-0" /> : <ChevronDown size={16} className="text-slate-400 shrink-0" />}
      </button>

      {open && (
        <div>
          {/* 設問 */}
          {q.question && (
            <div className="px-4 py-3 bg-slate-50 border-t border-b">
              <div className="flex items-center gap-1.5 mb-1">
                <BookMarked size={11} className="text-slate-400" />
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">設問</span>
              </div>
              <p className="text-sm text-slate-700 font-medium leading-relaxed">{q.question}</p>
              {q.underlined_text && (
                <div className="mt-2 px-3 py-2 bg-yellow-50 border border-yellow-200 rounded-xl">
                  <p className="text-[10px] font-bold text-yellow-600 mb-1">下線部</p>
                  <p className="text-sm text-yellow-900 leading-relaxed italic">{q.underlined_text}</p>
                </div>
              )}
            </div>
          )}

          {/* 自分の解答 */}
          <div className="px-4 py-3 border-b">
            <div className="flex items-center gap-1.5 mb-1.5">
              <User size={11} className="text-slate-400" />
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">自分の解答</span>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">{q.user_answer}</p>
          </div>

          {/* 模範解答 */}
          <div className="px-4 py-3 border-b bg-indigo-50/40">
            <div className="flex items-center gap-1.5 mb-1.5">
              <BookOpen size={11} className="text-indigo-400" />
              <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-wide">模範解答</span>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">{q.model_answer}</p>
          </div>

          {/* 良い点・改善点 */}
          <div className="grid grid-cols-2 divide-x">
            <div className="px-3 py-3 bg-emerald-50/50">
              <div className="flex items-center gap-1 mb-1">
                <CheckCircle2 size={11} className="text-emerald-500" />
                <span className="text-[10px] font-bold text-emerald-600">良い点</span>
              </div>
              <p className="text-xs text-emerald-800 leading-relaxed">{q.feedback_good || '—'}</p>
            </div>
            <div className="px-3 py-3 bg-amber-50/50">
              <div className="flex items-center gap-1 mb-1">
                <AlertCircle size={11} className="text-amber-500" />
                <span className="text-[10px] font-bold text-amber-600">改善点</span>
              </div>
              <p className="text-xs text-amber-800 leading-relaxed">{q.feedback_improve || '—'}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── パッセージを大問ごとに分割 ──────────────────────────────
function splitPassage(text: string): Record<string, string> {
  const result: Record<string, string> = {}
  const parts = text.split(/\n(?=【大問)/)
  for (const part of parts) {
    const match = part.match(/^【(大問[ⅠⅡ]+)】\n?/)
    if (match) {
      result[match[1]] = part.replace(match[0], '').trim()
    } else {
      result['その他'] = part.trim()
    }
  }
  return result
}
const passages = splitPassage(fb.passage_transcript)

// ── Page ────────────────────────────────────────────────────
export default function FeedbackV1() {
  const [tab, setTab] = useState<'I' | 'II'>('I')
  const [passageOpen, setPassageOpen] = useState(false)
  const [activeIdx, setActiveIdx] = useState<number | null>(null)
  const cardRefs = useRef<(HTMLDivElement | null)[]>([])
  const scoreBarRef = useRef<HTMLDivElement>(null)

  const currentGroup = tab === 'I' ? groupI : groupII
  const allQuestions = fb.questions

  function handlePillClick(globalIdx: number, groupIdx: number) {
    setActiveIdx(globalIdx)
    const newTab = fb.questions[globalIdx].number.includes('Ⅰ') ? 'I' : 'II'
    setTab(newTab)
    setTimeout(() => {
      cardRefs.current[groupIdx]?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 50)
  }

  const grade = fb.score >= 9 ? 'S' : fb.score >= 7 ? 'A' : fb.score >= 5 ? 'B' : fb.score >= 3 ? 'C' : 'D'

  return (
    <div className="min-h-screen bg-slate-100">
      <div className="max-w-lg mx-auto px-4 pt-4 pb-10 space-y-4">

        {/* nav */}
        <div className="flex items-center gap-2 pt-2">
          <Link href="/demo">
            <button className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600">
              <ArrowLeft size={14} /> デモ一覧
            </button>
          </Link>
          <span className="text-xs text-slate-300">／</span>
          <span className="text-xs font-semibold text-slate-600">A案：大問タブ × スコアバー型</span>
        </div>

        {/* スコアカード */}
        <div className="bg-white rounded-2xl border shadow-sm px-5 py-4 flex items-center gap-4">
          <div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">総合スコア</p>
            <p className={`text-4xl font-black ${scoreColor(fb.score)}`}>
              {fb.score}<span className="text-base font-normal text-slate-300">/10</span>
            </p>
            <div className="flex gap-0.5 mt-1.5">
              {Array.from({ length: 10 }).map((_, i) => (
                <Star key={i} size={10} className={i < fb.score ? 'fill-amber-400 text-amber-400' : 'text-slate-200'} />
              ))}
            </div>
          </div>
          <div className={`ml-auto text-6xl font-black ${scoreColor(fb.score)} opacity-80`}>{grade}</div>
        </div>

        {/* スコアバー（全問横スクロール） */}
        <div className="bg-white rounded-2xl border shadow-sm px-3 py-2.5">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-2 px-1">全問スコア一覧（タップでジャンプ）</p>
          <div ref={scoreBarRef} className="flex gap-1 overflow-x-auto pb-1 scrollbar-hide">
            <div className="flex gap-1 pr-2">
              <span className="shrink-0 self-center text-[10px] font-bold text-indigo-400 px-1">大問Ⅰ</span>
              {groupI.map((q, i) => (
                <ScorePill
                  key={q.number}
                  q={q}
                  active={activeIdx === fb.questions.indexOf(q)}
                  onClick={() => handlePillClick(fb.questions.indexOf(q), i)}
                />
              ))}
            </div>
            <div className="w-px bg-slate-200 shrink-0 self-stretch" />
            <div className="flex gap-1 pl-2">
              <span className="shrink-0 self-center text-[10px] font-bold text-violet-400 px-1">大問Ⅱ</span>
              {groupII.map((q, i) => (
                <ScorePill
                  key={q.number}
                  q={q}
                  active={activeIdx === fb.questions.indexOf(q)}
                  onClick={() => handlePillClick(fb.questions.indexOf(q), i)}
                />
              ))}
            </div>
          </div>
        </div>

        {/* 大問タブ */}
        <div className="flex gap-2">
          {(['I', 'II'] as const).map(t => {
            const avg = t === 'I' ? avgI : avgII
            const active = tab === t
            return (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`flex-1 rounded-xl py-3 px-4 text-left transition-all border ${
                  active
                    ? 'bg-white border-indigo-300 shadow-sm'
                    : 'bg-white/60 border-transparent hover:bg-white hover:border-slate-200'
                }`}
              >
                <p className={`text-xs font-bold mb-0.5 ${active ? 'text-indigo-600' : 'text-slate-400'}`}>大問{t === 'I' ? 'Ⅰ' : 'Ⅱ'}</p>
                <p className={`text-lg font-black ${scoreColor(avg)}`}>{avg}<span className="text-xs font-normal text-slate-300">/10</span></p>
                <p className="text-[10px] text-slate-400">{t === 'I' ? groupI.length : groupII.length}問</p>
              </button>
            )
          })}
        </div>

        {/* 問題文（タブ連動・折りたたみ） */}
        {(() => {
          const passageKey = tab === 'I' ? '大問Ⅰ' : '大問Ⅱ'
          const currentPassage = passages[passageKey] ?? ''
          return (
            <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
              <button
                onClick={() => setPassageOpen(o => !o)}
                className="w-full flex items-center justify-between px-4 py-3 hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <BookOpen size={14} className="text-indigo-400" />
                  <span className="text-sm font-bold text-slate-700">
                    英文パッセージ
                  </span>
                  <span className="text-xs font-semibold text-indigo-500 bg-indigo-50 px-2 py-0.5 rounded-full">
                    大問{tab === 'I' ? 'Ⅰ' : 'Ⅱ'}
                  </span>
                </div>
                {passageOpen ? <ChevronUp size={16} className="text-slate-400" /> : <ChevronDown size={16} className="text-slate-400" />}
              </button>
              {passageOpen ? (
                <div className="px-4 pb-4 border-t">
                  <p className="text-xs text-slate-500 leading-relaxed whitespace-pre-wrap pt-3">{currentPassage}</p>
                </div>
              ) : (
                <div className="px-4 pb-3 border-t">
                  <p className="text-xs text-slate-400 leading-relaxed pt-2 line-clamp-2">{currentPassage}</p>
                </div>
              )}
            </div>
          )
        })()}

        {/* 各問アコーディオン */}
        <div className="space-y-2">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide px-1">
            大問{tab === 'I' ? 'Ⅰ' : 'Ⅱ'} の各問
          </p>
          {currentGroup.map((q, i) => (
            <QuestionCard
              key={q.number}
              q={q}
              scrollRef={{ current: null } as React.RefObject<HTMLDivElement | null>}
            />
          ))}
        </div>

        {/* 全体フィードバック */}
        <div className="bg-white rounded-2xl border shadow-sm px-4 py-4 space-y-3">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">全体フィードバック</p>
          <div className="flex gap-2 items-start">
            <CheckCircle2 size={14} className="text-emerald-500 shrink-0 mt-0.5" />
            <p className="text-sm text-slate-600 leading-relaxed">{fb.feedback_good}</p>
          </div>
          <div className="flex gap-2 items-start">
            <AlertCircle size={14} className="text-amber-500 shrink-0 mt-0.5" />
            <p className="text-sm text-slate-500 leading-relaxed">{fb.feedback_improve}</p>
          </div>
        </div>

        {/* 苦手タグ */}
        <div className="bg-white rounded-2xl border shadow-sm px-4 py-3">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-2">苦手タグ</p>
          <div className="flex flex-wrap gap-1.5">
            {fb.weak_tags.map(t => (
              <span key={t} className="bg-red-50 text-red-600 border border-red-100 text-xs px-2.5 py-0.5 rounded-full">{t}</span>
            ))}
          </div>
        </div>

      </div>
    </div>
  )
}
