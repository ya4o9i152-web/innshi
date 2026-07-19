import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { AppShell } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/button'
import { ReviewDashboard } from '@/components/exercise/ReviewDashboard'
import Link from 'next/link'
import { Plus } from 'lucide-react'
import { Exercise } from '@/types'

export default async function EnglishPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const { data: exercises } = await supabase
    .from('exercises')
    .select('*')
    .eq('user_id', user.id)
    .eq('subject', 'english')
    .order('created_at', { ascending: false })

  const list = (exercises ?? []) as Exercise[]

  return (
    <AppShell>
      <div className="max-w-lg mx-auto px-4 pt-6 pb-8 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">英語演習</h1>
            <p className="text-sm text-muted-foreground">{list.length}問</p>
          </div>
          <Link href="/english/new">
            <Button size="sm" className="gap-1.5">
              <Plus size={16} />新規
            </Button>
          </Link>
        </div>
        <ReviewDashboard exercises={list} />
      </div>
    </AppShell>
  )
}
