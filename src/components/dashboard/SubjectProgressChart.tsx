'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, Tooltip } from 'recharts'

interface SubjectProgressChartProps {
  data: { subject: string; count: number; avgScore: number }[]
}

export function SubjectProgressChart({ data }: SubjectProgressChartProps) {
  const chartData = data.map(d => ({
    subject: d.subject,
    スコア: d.avgScore,
    問題数: Math.min(d.count * 10, 100),
  }))

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
          科目別達成度
        </CardTitle>
      </CardHeader>
      <CardContent>
        {data.every(d => d.count === 0) ? (
          <div className="h-40 flex items-center justify-center text-muted-foreground text-sm">
            演習を始めるとグラフが表示されます
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={200}>
            <RadarChart data={chartData}>
              <PolarGrid stroke="var(--color-border)" />
              <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: 'var(--color-muted-foreground)' }} />
              <Tooltip
                contentStyle={{
                  background: 'var(--color-card)',
                  border: '1px solid var(--color-border)',
                  borderRadius: '8px',
                  fontSize: 12,
                }}
              />
              <Radar name="平均スコア" dataKey="スコア" stroke="var(--color-primary)" fill="var(--color-primary)" fillOpacity={0.2} />
            </RadarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  )
}
