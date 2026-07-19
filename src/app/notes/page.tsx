import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { AppShell } from '@/components/layout/AppShell'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import Link from 'next/link'
import { Star, ChevronRight, StickyNote } from 'lucide-react'
import { Exercise, SUBJECT_LABELS, SubjectType, NURSING_CATEGORY_LABELS, NursingCategory } from '@/types'

export default async function NotesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: exercises } = await supabase
    .from('exercises')
    .select('*')
    .eq('user_id', user.id)
    .eq('is_flagged', true)
    .order('created_at', { ascending: false })

  const list = (exercises ?? []) as Exercise[]

  return (
    <AppShell>
      <div className="max-w-lg mx-auto px-4 pt-6 space-y-5">
        <div>
          <h1 className="text-xl font-bold">復習リスト</h1>
          <p className="text-sm text-muted-foreground">フラグを付けた問題 {list.length}件</p>
        </div>

        {list.length === 0 ? (
          <Card className="border-0 shadow-sm">
            <CardContent className="py-12 text-center space-y-2">
              <StickyNote size={32} className="text-muted-foreground/50 mx-auto" />
              <p className="text-muted-foreground text-sm">復習フラグの付いた問題はありません</p>
              <p className="text-xs text-muted-foreground">演習結果画面でフラグを付けられます</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {list.map(exercise => (
              <Link key={exercise.id} href={`/exercise/${exercise.id}`}>
                <Card className="border-0 shadow-sm hover:shadow-md transition-all active:scale-[0.98]">
                  <CardContent className="px-4 py-3.5 flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {exercise.question_text?.slice(0, 60) ?? '（画像問題）'}
                      </p>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <Badge variant="outline" className="text-xs h-4 px-1.5">
                          {SUBJECT_LABELS[exercise.subject]}
                        </Badge>
                        {exercise.nursing_category && (
                          <Badge variant="outline" className="text-xs h-4 px-1.5">
                            {NURSING_CATEGORY_LABELS[exercise.nursing_category as NursingCategory]}
                          </Badge>
                        )}
                        {exercise.weak_tags?.slice(0, 2).map(tag => (
                          <Badge key={tag} variant="secondary" className="text-xs h-4 px-1.5">{tag}</Badge>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {exercise.score && (
                        <div className="flex items-center gap-0.5 text-amber-500">
                          <Star size={12} className="fill-current" />
                          <span className="text-xs font-semibold">{exercise.score}</span>
                        </div>
                      )}
                      <ChevronRight size={16} className="text-muted-foreground" />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  )
}
