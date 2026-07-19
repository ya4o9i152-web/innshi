'use client'

import { useState } from 'react'
import { Md } from '@/components/ui/markdown'
import { CheckCircle2, AlertCircle, Star, BookOpen, User, BookMarked, TriangleAlert, ChevronDown, ChevronUp } from 'lucide-react'
import { ClaudeFeedback, QuestionFeedback } from '@/types'

// ── helpers ──────────────────────────────────────────────────
function scoreColorText(s: number) {
  return s >= 8 ? 'text-emerald-600' : s >= 5 ? 'text-amber-600' : 'text-red-500'
}
function scoreBgClass(s: number) {
  return s >= 8
    ? 'bg-emerald-100 text-emerald-700'
    : s >= 5
    ? 'bg-amber-100 text-amber-700'
    : 'bg-red-100 text-red-600'
}

function ScoreBadge({ score }: { score: number }) {
  return (
    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${scoreBgClass(score)}`}>
      {score}/10
    </span>
  )
}

// ── 大問グループ検出 ─────────────────────────────────────────
function getDaiBunKey(number: string): string {
  const m = number.match(/[ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ]+/)
  return m ? m[0] : ''
}

function groupQuestions(questions: QuestionFeedback[]): Record<string, QuestionFeedback[]> {
  const groups: Record<string, QuestionFeedback[]> = {}
  for (const q of questions) {
    const key = getDaiBunKey(q.number) || '__single__'
    if (!groups[key]) groups[key] = []
    groups[key].push(q)
  }
  return groups
}

// ── パッセージ分割 ───────────────────────────────────────────
// 【大問1】【大問Ⅰ】どちらの形式も対応し、出現順に配列で返す
function splitPassage(text: string): string[] {
  const parts = text.split(/\n(?=【大問)/)
  return parts
    .map(part => part.replace(/^【大問[^】]*】\n?/, '').trim())
    .filter(Boolean)
}

// ── QuestionCard（共通） ──────────────────────────────────────
function QuestionCard({ q, index, defaultOpen }: { q: QuestionFeedback; index: number; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen ?? index === 0)

  return (
    <div className="bg-white rounded-xl border shadow-sm overflow-hidden mb-3 last:mb-0">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-2.5 px-4 py-3 bg-slate-50 hover:bg-slate-100 transition-colors text-left data-[state=open]:border-b"
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <span className="text-sm font-bold">{q.number}</span>
            <ScoreBadge score={q.score} />
          </div>
          {q.question && (
            <p className="text-xs text-slate-500 truncate">{q.question}</p>
          )}
        </div>
        {open
          ? <ChevronUp size={15} className="text-slate-400 shrink-0" />
          : <ChevronDown size={15} className="text-slate-400 shrink-0" />}
      </button>

      {open && (
        <div>
          {q.question && (
            <div className="px-4 py-3 bg-slate-50 border-b">
              <div className="flex items-center gap-1.5 mb-1.5">
                <BookMarked size={11} className="text-slate-400" />
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">設問</span>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed font-medium">{q.question}</p>
              {q.underlined_text && (
                <div className="mt-2 px-3 py-2 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <div className="text-xs font-semibold text-yellow-700 mb-1">下線部</div>
                  <p className="text-sm text-yellow-900 leading-relaxed italic">{q.underlined_text}</p>
                </div>
              )}
            </div>
          )}
          <div className="px-4 py-3 border-b">
            <div className="flex items-center gap-1.5 mb-1.5">
              <User size={11} className="text-slate-400" />
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">自分の解答</span>
            </div>
            <div className="text-sm text-slate-600 leading-relaxed">
              <Md>{q.user_answer || '（未回答）'}</Md>
            </div>
          </div>
          <div className="px-4 py-3 border-b bg-indigo-50/30">
            <div className="flex items-center gap-1.5 mb-1.5">
              <BookOpen size={11} className="text-indigo-400" />
              <span className="text-xs font-semibold text-indigo-500 uppercase tracking-wide">模範解答</span>
            </div>
            <div className="text-sm text-slate-700 leading-relaxed">
              <Md>{q.model_answer}</Md>
            </div>
          </div>
          <div className="grid grid-cols-2 divide-x">
            <div className="px-3 py-3 bg-emerald-50/50">
              <div className="flex items-center gap-1 mb-1.5">
                <CheckCircle2 size={11} className="text-emerald-500" />
                <span className="text-xs font-semibold text-emerald-600">良い点</span>
              </div>
              <div className="text-xs text-emerald-800 leading-relaxed">
                <Md>{q.feedback_good || '—'}</Md>
              </div>
            </div>
            <div className="px-3 py-3 bg-amber-50/50">
              <div className="flex items-center gap-1 mb-1.5">
                <AlertCircle size={11} className="text-amber-500" />
                <span className="text-xs font-semibold text-amber-600">改善点</span>
              </div>
              <div className="text-xs text-amber-800 leading-relaxed">
                <Md>{q.feedback_improve || '—'}</Md>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── V1 レイアウト（大問タブ × スコアバー） ────────────────────
function FeedbackV1({
  feedback,
  groups,
  groupKeys,
  passages,
}: {
  feedback: ClaudeFeedback
  groups: Record<string, QuestionFeedback[]>
  groupKeys: string[]
  passages: string[]
}) {
  const [activeKey, setActiveKey] = useState(groupKeys[0])
  const [passageOpen, setPassageOpen] = useState(false)

  const grade = feedback.score >= 9 ? 'S' : feedback.score >= 7 ? 'A' : feedback.score >= 5 ? 'B' : feedback.score >= 3 ? 'C' : 'D'
  const activeIndex = groupKeys.indexOf(activeKey)
  const currentPassage = passages[activeIndex] ?? passages[0] ?? ''
  const currentQuestions = groups[activeKey] ?? []
  const allQuestions = feedback.questions ?? []

  // タブの平均スコア
  function tabAvg(key: string) {
    const qs = groups[key] ?? []
    if (!qs.length) return 0
    return Math.round(qs.reduce((a, q) => a + q.score, 0) / qs.length)
  }

  return (
    <div className="space-y-3">
      {/* OCR警告 */}
      {feedback.ocr_warning && (
        <div className="flex items-start gap-2.5 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
          <TriangleAlert size={15} className="text-amber-500 shrink-0 mt-0.5" />
          <p className="text-sm text-amber-800 leading-relaxed">{feedback.ocr_warning}</p>
        </div>
      )}

      {/* スコアカード */}
      <div className="bg-white rounded-2xl border shadow-sm px-5 py-4 flex items-center justify-between">
        <div>
          <div className="text-xs text-slate-400 font-semibold uppercase tracking-wide mb-1">総合スコア</div>
          <div className={`text-5xl font-black ${scoreColorText(feedback.score)}`}>
            {feedback.score}<span className="text-xl font-normal text-slate-400">/10</span>
          </div>
          <div className="flex gap-0.5 mt-2">
            {Array.from({ length: 10 }).map((_, i) => (
              <Star key={i} size={12} className={i < feedback.score ? 'fill-amber-400 text-amber-400' : 'text-slate-200'} />
            ))}
          </div>
        </div>
        <div className={`text-7xl font-black ${scoreColorText(feedback.score)} opacity-90`}>{grade}</div>
      </div>

      {/* スコアバー（全問横スクロール） */}
      <div className="bg-white rounded-2xl border shadow-sm px-3 py-2.5">
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-2 px-1">全問スコア</p>
        <div className="flex gap-1 overflow-x-auto pb-1">
          {groupKeys.map(key => (
            <div key={key} className="flex items-center gap-1 shrink-0">
              <span className="text-[10px] font-bold text-indigo-400 px-1">大問{key}</span>
              {(groups[key] ?? []).map(q => (
                <button
                  key={q.number}
                  onClick={() => { setActiveKey(key); setPassageOpen(false) }}
                  className={`shrink-0 flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-xl border transition-all ${
                    activeKey === key
                      ? 'border-indigo-300 bg-indigo-50'
                      : 'border-transparent bg-slate-50 hover:bg-slate-100'
                  }`}
                >
                  <span className="text-[10px] text-slate-400 whitespace-nowrap max-w-[48px] truncate">
                    {q.number.replace('問題', '').replace(`${key}`, '').replace(/^[-]/, '') || q.number.replace('問題', '')}
                  </span>
                  <span className={`text-xs font-bold ${scoreColorText(q.score)}`}>{q.score}</span>
                </button>
              ))}
              {groupKeys.indexOf(key) < groupKeys.length - 1 && (
                <div className="w-px h-8 bg-slate-200 mx-1 shrink-0" />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* 大問タブ */}
      <div className="flex gap-2">
        {groupKeys.map(key => {
          const a = tabAvg(key)
          const active = activeKey === key
          return (
            <button
              key={key}
              onClick={() => { setActiveKey(key); setPassageOpen(false) }}
              className={`flex-1 rounded-xl py-3 px-4 text-left transition-all border ${
                active ? 'bg-white border-indigo-300 shadow-sm' : 'bg-white/60 border-transparent hover:bg-white hover:border-slate-200'
              }`}
            >
              <p className={`text-xs font-bold mb-0.5 ${active ? 'text-indigo-600' : 'text-slate-400'}`}>大問{key}</p>
              <p className={`text-lg font-black ${scoreColorText(a)}`}>{a}<span className="text-xs font-normal text-slate-300">/10</span></p>
              <p className="text-[10px] text-slate-400">{(groups[key] ?? []).length}問</p>
            </button>
          )
        })}
      </div>

      {/* 英文パッセージ（タブ連動・折りたたみ） */}
      {currentPassage && (
        <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
          <button
            onClick={() => setPassageOpen(o => !o)}
            className="w-full flex items-center justify-between px-4 py-3 hover:bg-slate-50 transition-colors"
          >
            <div className="flex items-center gap-2">
              <BookOpen size={14} className="text-indigo-400" />
              <span className="text-sm font-bold text-slate-700">英文パッセージ</span>
              <span className="text-xs font-semibold text-indigo-500 bg-indigo-50 px-2 py-0.5 rounded-full">
                大問{activeKey}
              </span>
            </div>
            {passageOpen
              ? <ChevronUp size={16} className="text-slate-400" />
              : <ChevronDown size={16} className="text-slate-400" />}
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
      )}

      {/* 各問アコーディオン */}
      <div className="space-y-0">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide px-1 mb-2">
          大問{activeKey} の各問
        </p>
        {currentQuestions.map((q, i) => (
          <QuestionCard key={q.number} q={q} index={i} defaultOpen={i === 0} />
        ))}
      </div>

      {/* 全体フィードバック */}
      {(feedback.feedback_good || feedback.feedback_improve) && (
        <div className="bg-white rounded-xl border shadow-sm px-4 py-4 space-y-2">
          <div className="text-xs font-semibold text-slate-400 uppercase tracking-wide">全体フィードバック</div>
          {feedback.feedback_good && (
            <div className="flex gap-2 items-start">
              <CheckCircle2 size={14} className="text-emerald-500 shrink-0 mt-0.5" />
              <div className="text-sm text-slate-600 leading-relaxed"><Md>{feedback.feedback_good}</Md></div>
            </div>
          )}
          {feedback.feedback_improve && (
            <div className="flex gap-2 items-start">
              <AlertCircle size={14} className="text-amber-500 shrink-0 mt-0.5" />
              <div className="text-sm text-slate-500 leading-relaxed"><Md>{feedback.feedback_improve}</Md></div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ── メインコンポーネント ──────────────────────────────────────
interface FeedbackViewProps {
  userAnswer: string
  feedback: ClaudeFeedback
  passageTranscript?: string
}

export function FeedbackView({ userAnswer, feedback, passageTranscript }: FeedbackViewProps) {
  const hasQuestions = (feedback.questions?.length ?? 0) > 0
  const grade = feedback.score >= 9 ? 'S' : feedback.score >= 8 ? 'A' : feedback.score >= 6 ? 'B' : feedback.score >= 4 ? 'C' : 'D'

  // 大問グループを検出
  const groups = hasQuestions ? groupQuestions(feedback.questions!) : {}
  const groupKeys = Object.keys(groups).filter(k => k !== '__single__')
  const isMultiGroup = groupKeys.length >= 2

  // パッセージ分割
  const passage = passageTranscript ?? feedback.passage_transcript ?? ''
  const passages = passage ? splitPassage(passage) : []

  // ── V1レイアウト（大問タブ × スコアバー）──────────────────
  if (isMultiGroup) {
    return (
      <>
        <FeedbackV1
          feedback={feedback}
          groups={groups}
          groupKeys={groupKeys}
          passages={passages}
        />
        {/* 苦手タグ */}
        {(feedback.weak_tags?.length ?? 0) > 0 && (
          <div className="bg-white rounded-xl border shadow-sm px-4 py-3 mt-3">
            <div className="flex items-center gap-1.5 mb-2">
              <AlertCircle size={12} className="text-slate-400" />
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">苦手タグ</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {feedback.weak_tags.map(tag => (
                <span key={tag} className="bg-slate-100 text-slate-600 text-xs px-2.5 py-0.5 rounded-full">{tag}</span>
              ))}
            </div>
          </div>
        )}
        {/* 単語帳 */}
        {(feedback.flashcards?.length ?? 0) > 0 && (
          <div className="bg-white rounded-xl border shadow-sm px-4 py-3 mt-3">
            <div className="flex items-center gap-1.5 mb-2">
              <BookMarked size={12} className="text-indigo-400" />
              <span className="text-xs font-semibold text-indigo-500 uppercase tracking-wide">単語帳に追加された用語</span>
            </div>
            <div className="space-y-2">
              {feedback.flashcards.map(card => (
                <div key={card.term} className="flex gap-3 items-start">
                  <span className="text-xs font-bold text-indigo-600 shrink-0 w-20">{card.term}</span>
                  <span className="text-xs text-slate-500 leading-relaxed">{card.definition}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </>
    )
  }

  // ── 従来レイアウト（単問 or グループなし） ──────────────────
  return (
    <div className="space-y-3">
      {feedback.ocr_warning && (
        <div className="flex items-start gap-2.5 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
          <TriangleAlert size={15} className="text-amber-500 shrink-0 mt-0.5" />
          <p className="text-sm text-amber-800 leading-relaxed">{feedback.ocr_warning}</p>
        </div>
      )}

      {/* ヒーローカード */}
      <div className="bg-white rounded-2xl border shadow-sm px-5 py-5 flex items-center justify-between">
        <div>
          <div className="text-xs text-slate-400 font-semibold uppercase tracking-wide mb-1">総合スコア</div>
          <div className={`text-5xl font-black ${scoreColorText(feedback.score)}`}>
            {feedback.score}<span className="text-xl font-normal text-slate-400">/10</span>
          </div>
          <div className="flex gap-0.5 mt-2">
            {Array.from({ length: 10 }).map((_, i) => (
              <Star key={i} size={12} className={i < feedback.score ? 'fill-amber-400 text-amber-400' : 'text-slate-200'} />
            ))}
          </div>
        </div>
        <div className={`text-7xl font-black ${scoreColorText(feedback.score)} opacity-90`}>{grade}</div>
      </div>

      {/* 多問（単一グループ）モード */}
      {hasQuestions ? (
        <>
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide px-1">各問の結果</div>
          <div className="space-y-0">
            {feedback.questions!.map((q, i) => (
              <QuestionCard key={i} q={q} index={i} />
            ))}
          </div>
          {(feedback.feedback_good || feedback.feedback_improve) && (
            <div className="bg-white rounded-xl border shadow-sm px-4 py-4 space-y-2">
              <div className="text-xs font-semibold text-slate-400 uppercase tracking-wide">全体フィードバック</div>
              {feedback.feedback_good && (
                <div className="text-sm text-slate-600 leading-relaxed"><Md>{feedback.feedback_good}</Md></div>
              )}
              {feedback.feedback_improve && (
                <div className="text-sm text-slate-500 leading-relaxed"><Md>{feedback.feedback_improve}</Md></div>
              )}
            </div>
          )}
        </>
      ) : (
        /* 単問モード */
        <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
          <div className="px-4 py-4 space-y-3">
            <div>
              <div className="flex items-center gap-1.5 mb-1.5">
                <User size={11} className="text-slate-400" />
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">自分の解答</span>
              </div>
              <div className="text-sm text-slate-600 leading-relaxed"><Md>{userAnswer}</Md></div>
            </div>
            <div>
              <div className="flex items-center gap-1.5 mb-1.5">
                <BookOpen size={11} className="text-indigo-400" />
                <span className="text-xs font-semibold text-indigo-500 uppercase tracking-wide">模範解答</span>
              </div>
              <div className="text-sm text-slate-700 leading-relaxed"><Md>{feedback.model_answer}</Md></div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-emerald-50 rounded-xl px-3 py-2.5">
                <div className="flex items-center gap-1 mb-1.5">
                  <CheckCircle2 size={11} className="text-emerald-500" />
                  <span className="text-xs font-semibold text-emerald-600">良い点</span>
                </div>
                <div className="text-xs text-emerald-800 leading-relaxed"><Md>{feedback.feedback_good}</Md></div>
              </div>
              <div className="bg-amber-50 rounded-xl px-3 py-2.5">
                <div className="flex items-center gap-1 mb-1.5">
                  <AlertCircle size={11} className="text-amber-500" />
                  <span className="text-xs font-semibold text-amber-600">改善点</span>
                </div>
                <div className="text-xs text-amber-800 leading-relaxed"><Md>{feedback.feedback_improve}</Md></div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 苦手タグ */}
      {(feedback.weak_tags?.length ?? 0) > 0 && (
        <div className="bg-white rounded-xl border shadow-sm px-4 py-3">
          <div className="flex items-center gap-1.5 mb-2">
            <AlertCircle size={12} className="text-slate-400" />
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">苦手タグ</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {feedback.weak_tags.map(tag => (
              <span key={tag} className="bg-slate-100 text-slate-600 text-xs px-2.5 py-0.5 rounded-full">{tag}</span>
            ))}
          </div>
        </div>
      )}

      {/* 単語帳 */}
      {(feedback.flashcards?.length ?? 0) > 0 && (
        <div className="bg-white rounded-xl border shadow-sm px-4 py-3">
          <div className="flex items-center gap-1.5 mb-2">
            <BookMarked size={12} className="text-indigo-400" />
            <span className="text-xs font-semibold text-indigo-500 uppercase tracking-wide">単語帳に追加された用語</span>
          </div>
          <div className="space-y-2">
            {feedback.flashcards.map(card => (
              <div key={card.term} className="flex gap-3 items-start">
                <span className="text-xs font-bold text-indigo-600 shrink-0 w-20">{card.term}</span>
                <span className="text-xs text-slate-500 leading-relaxed">{card.definition}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
