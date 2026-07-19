'use client'

import { useState, useEffect, useRef } from 'react'
import { useParams } from 'next/navigation'
import { AppShell } from '@/components/layout/AppShell'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { createClient } from '@/lib/supabase/client'
import { callClaudeApi } from '@/lib/callClaudeApi'
import { Md } from '@/components/ui/markdown'
import { Exercise, ChatMessage } from '@/types'
import { toast } from 'sonner'
import { Loader2, ArrowLeft, Send } from 'lucide-react'
import Link from 'next/link'

export default function ChatPage() {
  const { exerciseId } = useParams<{ exerciseId: string }>()
  const [exercise, setExercise] = useState<Exercise>()
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const supabase = createClient()

  useEffect(() => {
    const fetchData = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const [{ data: ex }, { data: msgs }] = await Promise.all([
        supabase.from('exercises').select('*').eq('id', exerciseId).single(),
        supabase.from('chat_messages').select('*').eq('exercise_id', exerciseId).order('created_at'),
      ])
      if (ex) setExercise(ex as Exercise)
      if (msgs) setMessages(msgs as ChatMessage[])
    }
    fetchData()
  }, [exerciseId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const send = async () => {
    if (!input.trim() || !exercise) return
    setLoading(true)
    const userMsg = input
    setInput('')

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    // ユーザーメッセージを保存
    const { data: savedMsg } = await supabase.from('chat_messages').insert({
      user_id: user.id,
      exercise_id: exerciseId,
      role: 'user',
      content: userMsg,
    }).select().single()
    if (savedMsg) setMessages(prev => [...prev, savedMsg as ChatMessage])

    try {
      const exerciseContext = `問題: ${exercise.question_text ?? '(画像)'}\n解答: ${exercise.answer_text ?? '(画像)'}\n模範解答: ${exercise.model_answer ?? ''}\n苦手タグ: ${exercise.weak_tags?.join(', ')}`
      const res = await callClaudeApi({
        action: 'chat',
        exerciseContext,
        messages: [...messages, { role: 'user', content: userMsg }].map(m => ({
          role: m.role,
          content: m.content,
        })),
      })
      if (!res.ok) {
        const err = await res.json()
        toast.error(err.error || 'エラーが発生しました')
        setLoading(false)
        return
      }
      const { reply } = await res.json()

      const { data: aiMsg } = await supabase.from('chat_messages').insert({
        user_id: user.id,
        exercise_id: exerciseId,
        role: 'assistant',
        content: reply,
      }).select().single()
      if (aiMsg) setMessages(prev => [...prev, aiMsg as ChatMessage])
    } catch {
      toast.error('エラーが発生しました')
    }
    setLoading(false)
  }

  return (
    <AppShell>
      <div className="max-w-lg mx-auto flex flex-col h-[100dvh]">
        {/* ヘッダー */}
        <div className="px-4 pt-6 pb-3 flex items-center gap-3 border-b bg-background/95 backdrop-blur sticky top-0 z-10">
          <Link href={`/exercise/${exerciseId}`}>
            <Button variant="ghost" size="icon" className="h-9 w-9">
              <ArrowLeft size={18} />
            </Button>
          </Link>
          <div>
            <h1 className="text-base font-bold">概念深掘りチャット</h1>
            <p className="text-xs text-muted-foreground truncate max-w-[240px]">
              {exercise?.question_text?.slice(0, 40) ?? '問題'}
            </p>
          </div>
        </div>

        {/* メッセージ */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
          {messages.length === 0 && (
            <div className="text-center text-muted-foreground text-sm py-8">
              この演習について自由に質問できます
            </div>
          )}
          {messages.map(msg => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-primary text-primary-foreground rounded-br-sm whitespace-pre-wrap'
                    : 'bg-muted rounded-bl-sm'
                }`}
              >
                {msg.role === 'assistant' ? <Md>{msg.content}</Md> : msg.content}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="bg-muted rounded-2xl rounded-bl-sm px-4 py-3">
                <Loader2 size={16} className="animate-spin text-muted-foreground" />
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* 入力 */}
        <div className="px-4 py-3 border-t bg-background/95 backdrop-blur pb-[calc(4.5rem+env(safe-area-inset-bottom))]">
          <div className="flex gap-2">
            <Textarea
              placeholder="質問を入力..."
              value={input}
              onChange={e => setInput(e.target.value)}
              className="min-h-[44px] max-h-28 resize-none text-sm"
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  send()
                }
              }}
            />
            <Button onClick={send} disabled={!input.trim() || loading} size="icon" className="h-11 w-11 shrink-0">
              <Send size={16} />
            </Button>
          </div>
        </div>
      </div>
    </AppShell>
  )
}
