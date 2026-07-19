'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { CalendarDays, Loader2, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { callClaudeApi } from '@/lib/callClaudeApi'
import { Md } from '@/components/ui/markdown'

interface StudyScheduleCardProps {
  weakTags: string[]
  examDate: string
  subjectProgress: Record<string, number>
}

export function StudyScheduleCard({ weakTags, examDate, subjectProgress }: StudyScheduleCardProps) {
  const [schedule, setSchedule] = useState<string>()
  const [loading, setLoading] = useState(false)

  const handleGenerate = async () => {
    setLoading(true)
    try {
      const res = await callClaudeApi({ action: 'study_schedule', weakTags, examDate, subjectProgress })
      const data = await res.json()
      setSchedule(data.schedule)
    } catch {
      toast.error('スケジュールの生成に失敗しました')
    }
    setLoading(false)
  }

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
          <CalendarDays size={14} />
          今週の学習スケジュール
        </CardTitle>
      </CardHeader>
      <CardContent>
        {!schedule ? (
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">苦手分野と受験日をもとにスケジュールを提案します</p>
            <Button onClick={handleGenerate} disabled={loading} className="w-full" variant="outline">
              {loading ? <><Loader2 size={16} className="animate-spin mr-2" />生成中...</> : 'スケジュールを生成'}
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="text-sm">{schedule && <Md>{schedule}</Md>}</div>
            <Button onClick={handleGenerate} disabled={loading} variant="outline" size="sm" className="gap-1.5">
              {loading ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
              再生成
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
