'use client'

import { useState, useEffect } from 'react'
import { AppShell } from '@/components/layout/AppShell'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { createClient } from '@/lib/supabase/client'
import { Flashcard, SUBJECT_LABELS, SubjectType } from '@/types'
import { toast } from 'sonner'
import { RotateCcw, Check, BookMarked } from 'lucide-react'

export default function FlashcardsPage() {
  const [cards, setCards] = useState<Flashcard[]>([])
  const [currentIdx, setCurrentIdx] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [filter, setFilter] = useState<'all' | 'unmastered'>('unmastered')
  const [subjectFilter, setSubjectFilter] = useState<'all' | 'english' | 'nursing'>('all')
  const supabase = createClient()

  useEffect(() => {
    const fetch = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const query = supabase.from('flashcards').select('*').eq('user_id', user.id).order('created_at', { ascending: false })
      if (filter === 'unmastered') query.eq('is_mastered', false)
      if (subjectFilter !== 'all') query.eq('subject', subjectFilter)
      const { data } = await query
      setCards(data ?? [])
      setCurrentIdx(0)
      setFlipped(false)
    }
    fetch()
  }, [filter, subjectFilter])

  const markMastered = async () => {
    const card = cards[currentIdx]
    await supabase.from('flashcards').update({ is_mastered: true }).eq('id', card.id)
    toast.success('習得済みにしました')
    setCards(prev => prev.filter(c => c.id !== card.id))
    setFlipped(false)
  }

  const next = () => {
    setCurrentIdx(i => (i + 1) % cards.length)
    setFlipped(false)
  }

  const current = cards[currentIdx]

  return (
    <AppShell>
      <div className="max-w-lg mx-auto px-4 pt-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">単語帳</h1>
            <p className="text-sm text-muted-foreground">{cards.length}枚</p>
          </div>
          <div className="flex flex-col gap-1.5 items-end">
            <div className="flex gap-2">
              <Button size="sm" variant={filter === 'unmastered' ? 'default' : 'outline'} onClick={() => setFilter('unmastered')} className="text-xs">未習得</Button>
              <Button size="sm" variant={filter === 'all' ? 'default' : 'outline'} onClick={() => setFilter('all')} className="text-xs">すべて</Button>
            </div>
            <div className="flex gap-1.5">
              <Button size="sm" variant={subjectFilter === 'all' ? 'secondary' : 'ghost'} onClick={() => setSubjectFilter('all')} className="text-xs h-7">全科目</Button>
              <Button size="sm" variant={subjectFilter === 'english' ? 'secondary' : 'ghost'} onClick={() => setSubjectFilter('english')} className="text-xs h-7">英語</Button>
              <Button size="sm" variant={subjectFilter === 'nursing' ? 'secondary' : 'ghost'} onClick={() => setSubjectFilter('nursing')} className="text-xs h-7">看護学</Button>
            </div>
          </div>
        </div>

        {cards.length === 0 ? (
          <Card className="border-0 shadow-sm">
            <CardContent className="py-12 text-center space-y-2">
              <BookMarked size={32} className="text-muted-foreground/50 mx-auto" />
              <p className="text-muted-foreground text-sm">
                {filter === 'unmastered' ? '未習得のカードはありません' : 'まだカードがありません'}
              </p>
              <p className="text-xs text-muted-foreground">演習を添削すると自動で追加されます</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Badge variant="secondary">{currentIdx + 1} / {cards.length}</Badge>
              {current.subject && (
                <Badge variant="outline" className="text-xs">
                  {SUBJECT_LABELS[current.subject as SubjectType]}
                  {current.category && ` / ${current.category}`}
                </Badge>
              )}
            </div>

            {/* フラッシュカード */}
            <div
              onClick={() => setFlipped(f => !f)}
              className="cursor-pointer select-none"
            >
              <Card className={`border-0 shadow-md transition-all min-h-48 ${flipped ? 'bg-primary/5' : 'bg-card'}`}>
                <CardContent className="flex flex-col items-center justify-center min-h-48 px-6 py-8 text-center">
                  {!flipped ? (
                    <div>
                      <p className="text-xs text-muted-foreground mb-3 uppercase tracking-wide">用語</p>
                      <p className="text-2xl font-bold">{current.term}</p>
                      <p className="text-xs text-muted-foreground mt-4">タップして答えを表示</p>
                    </div>
                  ) : (
                    <div>
                      <p className="text-xs text-primary mb-3 uppercase tracking-wide font-semibold">意味・定義</p>
                      <p className="text-base leading-relaxed">{current.definition}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Button variant="outline" onClick={next} className="gap-1.5">
                <RotateCcw size={15} />
                次へ
              </Button>
              <Button onClick={markMastered} className="gap-1.5">
                <Check size={15} />
                習得済み
              </Button>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  )
}
