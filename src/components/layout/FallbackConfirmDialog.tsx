'use client'

import { useEffect, useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

// 模擬試験など複数リクエストが並列実行される場面では、ほぼ同時に複数回呼ばれうる。
// 単一のresolverだと後着の呼び出しが先着の待ち状態を上書きして永久に解決されなくなるため、
// キューで管理し1回のユーザー回答を待機中の全リクエストに適用する。
let resolvers: ((confirmed: boolean) => void)[] = []
let setDialogState: ((state: { open: boolean; message: string }) => void) | null = null

export function confirmProviderFallback(message: string): Promise<boolean> {
  return new Promise(resolve => {
    resolvers.push(resolve)
    if (resolvers.length === 1) {
      setDialogState?.({ open: true, message })
    }
  })
}

export function FallbackConfirmDialog() {
  const [state, setState] = useState({ open: false, message: '' })

  useEffect(() => {
    setDialogState = setState
    return () => { setDialogState = null }
  }, [])

  const respond = (confirmed: boolean) => {
    setState(s => ({ ...s, open: false }))
    const pending = resolvers
    resolvers = []
    pending.forEach(r => r(confirmed))
  }

  return (
    <Dialog open={state.open} onOpenChange={(open: boolean) => { if (!open) respond(false) }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>AIサーバーが混雑しています</DialogTitle>
          <DialogDescription>{state.message}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => respond(false)}>キャンセル</Button>
          <Button onClick={() => respond(true)}>OpenAIに切り替える</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
