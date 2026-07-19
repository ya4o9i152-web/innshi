'use client'

import { useState, useEffect } from 'react'
import { AppShell } from '@/components/layout/AppShell'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { Loader2, Eye, EyeOff, Key, CheckCircle2, Trash2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

function ApiKeySection({
  label,
  description,
  placeholder,
  maskedKey,
  loading,
  onSave,
  onDelete,
}: {
  label: string
  description: string
  placeholder: string
  maskedKey: string | null
  loading: boolean
  onSave: (key: string) => Promise<void>
  onDelete: () => Promise<void>
}) {
  const [value, setValue] = useState('')
  const [show, setShow] = useState(false)
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    if (!value.trim()) return
    setSaving(true)
    await onSave(value.trim())
    setValue('')
    setSaving(false)
  }

  const handleDelete = async () => {
    setSaving(true)
    await onDelete()
    setSaving(false)
  }

  return (
    <Card className="border-0 shadow-sm">
      <CardContent className="px-4 py-4 space-y-4">
        <div className="flex items-center gap-2">
          <Key size={16} className="text-primary" />
          <span className="text-sm font-semibold">{label}</span>
        </div>

        {loading ? (
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <Loader2 size={14} className="animate-spin" />
            読み込み中...
          </div>
        ) : maskedKey ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-900">
              <CheckCircle2 size={14} className="text-green-600 shrink-0" />
              <span className="text-sm text-green-700 dark:text-green-400 font-mono">{maskedKey}</span>
            </div>
            <p className="text-xs text-muted-foreground">新しいキーを入力すると上書き保存されます。</p>
            <div className="space-y-2">
              <div className="relative">
                <Input
                  type={show ? 'text' : 'password'}
                  placeholder={placeholder}
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="pr-10 font-mono text-sm"
                />
                <button type="button" onClick={() => setShow(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  {show ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
              <div className="flex gap-2">
                <Button onClick={handleSave} disabled={!value.trim() || saving} className="flex-1" size="sm">
                  {saving ? <Loader2 size={14} className="animate-spin mr-1.5" /> : null}
                  更新する
                </Button>
                <Button onClick={handleDelete} disabled={saving} variant="outline" size="sm" className="text-destructive hover:text-destructive border-destructive/30 hover:bg-destructive/5">
                  <Trash2 size={14} />
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">APIキー</Label>
              <div className="relative">
                <Input
                  type={show ? 'text' : 'password'}
                  placeholder={placeholder}
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="pr-10 font-mono text-sm"
                />
                <button type="button" onClick={() => setShow(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  {show ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
              <Button onClick={handleSave} disabled={!value.trim() || saving} className="w-full">
                {saving ? <Loader2 size={14} className="animate-spin mr-1.5" /> : null}
                保存する
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export default function SettingsPage() {
  const [loading, setLoading] = useState(true)
  const [geminiMasked, setGeminiMasked] = useState<string | null>(null)
  const [openaiMasked, setOpenaiMasked] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/settings')
      .then(r => r.json())
      .then(data => {
        setGeminiMasked(data.geminiMaskedKey ?? null)
        setOpenaiMasked(data.openaiMaskedKey ?? null)
      })
      .finally(() => setLoading(false))
  }, [])

  const saveGemini = async (key: string) => {
    const res = await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ geminiApiKey: key }),
    })
    const data = await res.json()
    if (!res.ok) { toast.error(data.error || '保存に失敗しました'); return }
    toast.success('Gemini APIキーを保存しました')
    setGeminiMasked(`AIza...${key.slice(-4)}`)
  }

  const deleteGemini = async () => {
    await fetch('/api/settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ geminiApiKey: '' }) })
    toast.success('Gemini APIキーを削除しました')
    setGeminiMasked(null)
  }

  const saveOpenai = async (key: string) => {
    const res = await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ openaiApiKey: key }),
    })
    const data = await res.json()
    if (!res.ok) { toast.error(data.error || '保存に失敗しました'); return }
    toast.success('OpenAI APIキーを保存しました')
    setOpenaiMasked(`sk-...${key.slice(-4)}`)
  }

  const deleteOpenai = async () => {
    await fetch('/api/settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ openaiApiKey: '' }) })
    toast.success('OpenAI APIキーを削除しました')
    setOpenaiMasked(null)
  }

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    window.location.href = '/auth/login'
  }

  return (
    <AppShell>
      <div className="max-w-lg mx-auto px-4 pt-6 space-y-5">
        <div>
          <h1 className="text-xl font-bold">設定</h1>
          <p className="text-sm text-muted-foreground">APIキーとアカウント管理</p>
        </div>

        <ApiKeySection
          label="Gemini APIキー（採点・添削用）"
          description="Google AI Studio でAPIキーを取得して入力してください。AI採点・添削・面接対策で使用されます。"
          placeholder="AIzaSy..."
          maskedKey={geminiMasked}
          loading={loading}
          onSave={saveGemini}
          onDelete={deleteGemini}
        />

        <ApiKeySection
          label="OpenAI APIキー（画像読み取り用）"
          description="platform.openai.com でAPIキーを取得して入力してください。問題・解答画像の文字起こしに使用されます。"
          placeholder="sk-proj-..."
          maskedKey={openaiMasked}
          loading={loading}
          onSave={saveOpenai}
          onDelete={deleteOpenai}
        />

        <Card className="border-0 shadow-sm">
          <CardContent className="px-4 py-4">
            <Button variant="outline" onClick={handleLogout} className="w-full text-muted-foreground">
              ログアウト
            </Button>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  )
}
