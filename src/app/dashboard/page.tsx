import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { AppShell } from '@/components/layout/AppShell'
import { CountdownCard } from '@/components/dashboard/CountdownCard'
import { SubjectProgressChart } from '@/components/dashboard/SubjectProgressChart'
import { WeakAreaChart } from '@/components/dashboard/WeakAreaChart'
import { StudyScheduleCard } from '@/components/dashboard/StudyScheduleCard'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { SUBJECT_LABELS, SubjectType, NURSING_CATEGORY_LABELS } from '@/types'
import Link from 'next/link'
import { Plus, BookOpen, Brain, Mic, BookMarked, ClipboardList, FileText, StickyNote, MessageCircle } from 'lucide-react'

const quickLinks = [
  { href: '/english/new', icon: BookOpen, label: '英語演習', color: 'bg-blue-500/10 text-blue-600' },
  { href: '/nursing/new', icon: Brain, label: '看護学演習', color: 'bg-teal-500/10 text-teal-600' },
  { href: '/interview', icon: Mic, label: '面接練習', color: 'bg-purple-500/10 text-purple-600' },
  { href: '/mock-exam', icon: ClipboardList, label: '模擬試験', color: 'bg-orange-500/10 text-orange-600' },
  { href: '/proposal', icon: FileText, label: '研究計画書', color: 'bg-pink-500/10 text-pink-600' },
  { href: '/notes', icon: StickyNote, label: '復習リスト', color: 'bg-amber-500/10 text-amber-600' },
]

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const [profileRes, exercisesRes] = await Promise.all([
    supabase.from('profiles').select('exam_date').eq('id', user.id).single(),
    supabase.from('exercises').select('subject, score, weak_tags, created_at').eq('user_id', user.id),
  ])

  const examDate = profileRes.data?.exam_date ?? '2026-08-15'
  const exercises = exercisesRes.data ?? []

  // 科目別達成度
  const subjectData = (['english', 'nursing', 'interview'] as SubjectType[]).map(subject => {
    const subjectExercises = exercises.filter(e => e.subject === subject)
    const scores = subjectExercises.filter(e => e.score).map(e => e.score as number)
    return {
      subject: SUBJECT_LABELS[subject],
      count: subjectExercises.length,
      avgScore: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length * 10) : 0,
    }
  })

  // 苦手タグ集計
  const tagCounts: Record<string, number> = {}
  exercises.forEach(e => {
    (e.weak_tags ?? []).forEach((tag: string) => {
      tagCounts[tag] = (tagCounts[tag] ?? 0) + 1
    })
  })
  const weakTags = Object.entries(tagCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([tag, count]) => ({ tag, count }))

  const allWeakTags = exercises.flatMap(e => e.weak_tags ?? [])
  const englishCount = exercises.filter(e => e.subject === 'english').length
  const nursingCount = exercises.filter(e => e.subject === 'nursing').length
  const dominantSubject: SubjectType = nursingCount >= englishCount ? 'nursing' : 'english'
  const subjectProgress = Object.fromEntries(subjectData.map(d => [d.subject, d.avgScore]))

  const totalExercises = exercises.length
  const thisWeek = exercises.filter(e => {
    const created = new Date(e.created_at)
    const weekAgo = new Date()
    weekAgo.setDate(weekAgo.getDate() - 7)
    return created >= weekAgo
  }).length

  return (
    <AppShell>
      <div className="max-w-lg mx-auto px-4 pt-6 space-y-5">
        {/* ヘッダー */}
        <div>
          <h1 className="text-xl font-bold">受験対策</h1>
          <p className="text-sm text-muted-foreground">精神科専門看護師 大学院入試</p>
        </div>

        {/* カウントダウン */}
        <CountdownCard examDate={examDate} />

        {/* 統計 */}
        <div className="grid grid-cols-2 gap-3">
          <Card className="border-0 shadow-sm">
            <CardContent className="py-4 px-4">
              <p className="text-xs text-muted-foreground">総演習数</p>
              <p className="text-2xl font-bold text-primary">{totalExercises}</p>
              <p className="text-xs text-muted-foreground">問題</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardContent className="py-4 px-4">
              <p className="text-xs text-muted-foreground">今週の演習</p>
              <p className="text-2xl font-bold text-primary">{thisWeek}</p>
              <p className="text-xs text-muted-foreground">問題</p>
            </CardContent>
          </Card>
        </div>

        {/* クイックアクセス */}
        <div>
          <h2 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wide">クイックアクセス</h2>
          <div className="grid grid-cols-3 gap-2">
            {quickLinks.map(({ href, icon: Icon, label, color }) => (
              <Link key={href} href={href}>
                <Card className="border-0 shadow-sm hover:shadow-md transition-all active:scale-95">
                  <CardContent className="flex flex-col items-center gap-2 py-4 px-2">
                    <div className={`p-2.5 rounded-xl ${color}`}>
                      <Icon size={18} />
                    </div>
                    <span className="text-xs font-medium text-center leading-tight">{label}</span>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>

        {/* 科目別達成度 */}
        <SubjectProgressChart data={subjectData} />

        {/* 苦手分野 */}
        <WeakAreaChart
          weakTags={weakTags}
          totalCount={totalExercises}
          allWeakTags={allWeakTags}
          dominantSubject={dominantSubject}
        />

        {/* 学習スケジュール */}
        <StudyScheduleCard
          weakTags={allWeakTags}
          examDate={examDate}
          subjectProgress={subjectProgress}
        />

        <div className="h-2" />
      </div>
    </AppShell>
  )
}
