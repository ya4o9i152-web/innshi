import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { AppShell } from '@/components/layout/AppShell'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { ReviewDashboard } from '@/components/exercise/ReviewDashboard'
import Link from 'next/link'
import { Plus, Star, Brain } from 'lucide-react'
import { Exercise, NursingCategory, NURSING_CATEGORY_LABELS } from '@/types'

export default async function NursingPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: exercises } = await supabase
    .from('exercises')
    .select('*')
    .eq('user_id', user.id)
    .eq('subject', 'nursing')
    .order('created_at', { ascending: false })

  const list = (exercises ?? []) as Exercise[]

  const categoryStats = Object.entries(NURSING_CATEGORY_LABELS).map(([cat, label]) => {
    const catExercises = list.filter(e => e.nursing_category === cat)
    const scores = catExercises.filter(e => e.score).map(e => e.score as number)
    return {
      category: cat as NursingCategory,
      label,
      count: catExercises.length,
      avgScore: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length * 10) / 10 : 0,
    }
  })

  return (
    <AppShell>
      <div className="max-w-lg mx-auto px-4 pt-6 pb-8 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">精神看護学</h1>
            <p className="text-sm text-muted-foreground">{list.length}問</p>
          </div>
          <Link href="/nursing/new">
            <Button size="sm" className="gap-1.5">
              <Plus size={16} />新規
            </Button>
          </Link>
        </div>

        {/* カテゴリ別達成度 */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">カテゴリ別達成度</p>
          {categoryStats.map(({ category, label, count, avgScore }) => (
            <Card key={category} className="border-0 shadow-sm">
              <CardContent className="px-4 py-3 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Brain size={14} className="text-teal-600" />
                    <span className="text-sm font-medium">{label}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">{count}問</span>
                    {avgScore > 0 && (
                      <div className="flex items-center gap-0.5 text-amber-500">
                        <Star size={11} className="fill-current" />
                        <span className="text-xs font-semibold">{avgScore}</span>
                      </div>
                    )}
                  </div>
                </div>
                <Progress value={Math.min(count * 10, 100)} className="h-1.5" />
              </CardContent>
            </Card>
          ))}
        </div>

        <ReviewDashboard exercises={list} />
      </div>
    </AppShell>
  )
}
