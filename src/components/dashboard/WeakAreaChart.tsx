'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { TrendingDown, AlertCircle, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { callClaudeApi } from '@/lib/callClaudeApi'
import { Md } from '@/components/ui/markdown'
import { SubjectType } from '@/types'

interface WeakAreaChartProps {
  weakTags: { tag: string; count: number }[]
  totalCount: number
  allWeakTags: string[]
  dominantSubject: SubjectType
}

export function WeakAreaChart({ weakTags, totalCount, allWeakTags, dominantSubject }: WeakAreaChartProps) {
  const [analysis, setAnalysis] = useState<string>()
  const [loadingAnalysis, setLoadingAnalysis] = useState(false)
  const maxCount = Math.max(...weakTags.map(t => t.count), 1)

  const handleAnalyze = async () => {
    setLoadingAnalysis(true)
    try {
      const res = await callClaudeApi({ action: 'analyze_weak', weakTags: allWeakTags, subject: dominantSubject })
      const data = await res.json()
      setAnalysis(data.analysis)
    } catch {
      toast.error('分析に失敗しました')
    }
    setLoadingAnalysis(false)
  }

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
          <TrendingDown size={14} />
          苦手分野ランキング
        </CardTitle>
      </CardHeader>
      <CardContent>
        {weakTags.length === 0 ? (
          <div className="h-24 flex items-center justify-center text-muted-foreground text-sm">
            添削を行うと苦手分野が表示されます
          </div>
        ) : (
          <div className="space-y-2.5">
            {weakTags.slice(0, 5).map(({ tag, count }, i) => (
              <div key={tag} className="space-y-1">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    {i === 0 && <AlertCircle size={12} className="text-red-500" />}
                    <span className="text-sm font-medium">{tag}</span>
                  </div>
                  <Badge variant="secondary" className="text-xs h-5">
                    {count}回
                  </Badge>
                </div>
                <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary rounded-full transition-all"
                    style={{ width: `${(count / maxCount) * 100}%` }}
                  />
                </div>
              </div>
            ))}
            {totalCount >= 10 && (
              <div className="pt-2 space-y-2">
                {!analysis ? (
                  <Button variant="outline" size="sm" className="w-full gap-1.5" onClick={handleAnalyze} disabled={loadingAnalysis}>
                    {loadingAnalysis ? <Loader2 size={13} className="animate-spin" /> : null}
                    Claude による傾向分析
                  </Button>
                ) : (
                  <div className="space-y-2">
                    <Card className="border-0 bg-primary/5">
                      <CardContent className="px-3 py-3">
                        <p className="text-xs font-semibold text-primary mb-1.5">傾向分析</p>
                        <div className="text-xs">{analysis && <Md>{analysis}</Md>}</div>
                      </CardContent>
                    </Card>
                    <Button variant="outline" size="sm" className="gap-1.5" onClick={handleAnalyze} disabled={loadingAnalysis}>
                      {loadingAnalysis ? <Loader2 size={13} className="animate-spin" /> : null}
                      再分析
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
