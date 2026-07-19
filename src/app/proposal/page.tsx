'use client'

import { useState, useEffect } from 'react'
import { AppShell } from '@/components/layout/AppShell'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { createClient } from '@/lib/supabase/client'
import { callClaudeApi } from '@/lib/callClaudeApi'
import { Md } from '@/components/ui/markdown'
import { ResearchProposal } from '@/types'
import { toast } from 'sonner'
import { Loader2, Plus, ChevronDown, GitBranch } from 'lucide-react'

export default function ProposalPage() {
  const [proposals, setProposals] = useState<ResearchProposal[]>([])
  const [newTitle, setNewTitle] = useState('')
  const [newContent, setNewContent] = useState('')
  const [saving, setSaving] = useState(false)
  const [reviewing, setReviewing] = useState(false)
  const [feedback, setFeedback] = useState<string>()
  const [showForm, setShowForm] = useState(false)
  const [expandedId, setExpandedId] = useState<string>()
  const [comparingId, setComparingId] = useState<string>()
  const [comparisonResult, setComparisonResult] = useState<Record<string, string>>({})
  const supabase = createClient()

  const fetchProposals = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data } = await supabase
      .from('research_proposals')
      .select('*')
      .eq('user_id', user.id)
      .order('version', { ascending: false })
    setProposals(data ?? [])
  }

  useEffect(() => { fetchProposals() }, [])

  const save = async () => {
    if (!newContent) return
    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const nextVersion = proposals.length > 0 ? proposals[0].version + 1 : 1
    await supabase.from('research_proposals').insert({
      user_id: user.id,
      version: nextVersion,
      title: newTitle || null,
      content: newContent,
    })
    toast.success(`v${nextVersion} を保存しました`)
    setNewTitle('')
    setNewContent('')
    setShowForm(false)
    fetchProposals()
    setSaving(false)
  }

  const handleCompare = async (proposal: ResearchProposal) => {
    const prev = proposals.find(p => p.version === proposal.version - 1)
    if (!prev) { toast.error('前バージョンが見つかりません'); return }
    setComparingId(proposal.id)
    try {
      const res = await callClaudeApi({
        action: 'compare_proposals',
        prevContent: prev.content,
        nextContent: proposal.content,
        prevVersion: prev.version,
        nextVersion: proposal.version,
      })
      const data = await res.json()
      setComparisonResult(prev => ({ ...prev, [proposal.id]: data.result }))
    } catch {
      toast.error('比較に失敗しました')
    }
    setComparingId(undefined)
  }

  const reviewLatest = async () => {
    if (proposals.length === 0) return
    setReviewing(true)
    try {
      const res = await callClaudeApi({
        action: 'grade',
        subject: 'interview',
        questionText: '研究計画書のレビューをお願いします。目的・方法・意義の一貫性を評価し、改善点を指摘してください。',
        answerText: proposals[0].content,
      })
      const data = await res.json()
      setFeedback(data.feedback_improve)
      await supabase.from('research_proposals')
        .update({ feedback: data.feedback_improve })
        .eq('id', proposals[0].id)
      toast.success('フィードバックを生成しました')
    } catch {
      toast.error('エラーが発生しました')
    }
    setReviewing(false)
  }

  return (
    <AppShell>
      <div className="max-w-lg mx-auto px-4 pt-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">研究計画書</h1>
            <p className="text-sm text-muted-foreground">バージョン管理</p>
          </div>
          <Button size="sm" onClick={() => setShowForm(v => !v)} className="gap-1.5">
            <Plus size={16} />新規登録
          </Button>
        </div>

        {showForm && (
          <Card className="border-0 shadow-sm">
            <CardContent className="px-4 py-4 space-y-3">
              <div className="space-y-1.5">
                <Label className="text-sm">タイトル（任意）</Label>
                <Input
                  placeholder="例：第3稿（面接練習後の修正）"
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm">研究計画書の内容</Label>
                <Textarea
                  placeholder="研究計画書の内容を貼り付けてください..."
                  value={newContent}
                  onChange={e => setNewContent(e.target.value)}
                  className="min-h-40 text-sm resize-none"
                />
              </div>
              <Button onClick={save} disabled={!newContent || saving} className="w-full">
                {saving ? <><Loader2 size={16} className="animate-spin mr-2" />保存中...</> : '保存する'}
              </Button>
            </CardContent>
          </Card>
        )}

        {proposals.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                onClick={reviewLatest}
                disabled={reviewing}
                className="gap-1.5 text-sm"
              >
                {reviewing ? <Loader2 size={14} className="animate-spin" /> : <GitBranch size={14} />}
                最新版をAIレビュー
              </Button>
            </div>

            {feedback && (
              <Card className="border-0 bg-primary/5">
                <CardContent className="px-4 py-3">
                  <p className="text-xs font-semibold text-primary mb-1.5">AIフィードバック</p>
                  <div className="text-sm"><Md>{feedback}</Md></div>
                </CardContent>
              </Card>
            )}

            <div className="space-y-2">
              {proposals.map(p => (
                <Card key={p.id} className="border-0 shadow-sm">
                  <CardContent className="px-4 py-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Badge>v{p.version}</Badge>
                        <span className="text-sm font-medium">{p.title ?? '無題'}</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 text-xs gap-1"
                        onClick={() => setExpandedId(expandedId === p.id ? undefined : p.id)}
                      >
                        {expandedId === p.id ? '折りたたむ' : '詳細を見る'}
                        <ChevronDown size={12} className={`transition-transform ${expandedId === p.id ? 'rotate-180' : ''}`} />
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {new Date(p.created_at).toLocaleDateString('ja-JP')}
                    </p>
                    {expandedId === p.id && (
                      <div className="space-y-3 border-t pt-3">
                        <p className="text-sm leading-relaxed whitespace-pre-wrap">{p.content}</p>
                        {p.version > 1 && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="gap-1.5 text-xs"
                            onClick={() => handleCompare(p)}
                            disabled={comparingId === p.id}
                          >
                            {comparingId === p.id ? <Loader2 size={12} className="animate-spin" /> : <GitBranch size={12} />}
                            前バージョンと比較
                          </Button>
                        )}
                        {comparisonResult[p.id] && (
                          <Card className="border-0 bg-primary/5">
                            <CardContent className="px-3 py-3">
                              <p className="text-xs font-semibold text-primary mb-1.5">バージョン比較</p>
                              <div className="text-xs"><Md>{comparisonResult[p.id]}</Md></div>
                            </CardContent>
                          </Card>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {proposals.length === 0 && !showForm && (
          <Card className="border-0 border-dashed border-2 border-border shadow-none">
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground text-sm">研究計画書を登録してください</p>
            </CardContent>
          </Card>
        )}
      </div>
    </AppShell>
  )
}
