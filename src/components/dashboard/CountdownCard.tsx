'use client'

import { Card, CardContent } from '@/components/ui/card'
import { CalendarDays } from 'lucide-react'

interface CountdownCardProps {
  examDate: string
}

export function CountdownCard({ examDate }: CountdownCardProps) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const exam = new Date(examDate)
  exam.setHours(0, 0, 0, 0)
  const days = Math.ceil((exam.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))

  const urgency = days <= 30 ? 'text-red-500' : days <= 60 ? 'text-amber-500' : 'text-primary'

  return (
    <Card className="bg-gradient-to-br from-primary/10 to-accent/20 border-0 shadow-sm">
      <CardContent className="flex items-center gap-4 py-5 px-5">
        <div className="p-3 bg-primary/10 rounded-xl">
          <CalendarDays size={24} className="text-primary" />
        </div>
        <div>
          <p className="text-xs text-muted-foreground font-medium">受験まで</p>
          <p className={`text-3xl font-bold ${urgency}`}>
            {days > 0 ? `${days}日` : days === 0 ? '今日！' : '終了'}
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {new Date(examDate).toLocaleDateString('ja-JP', { year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
