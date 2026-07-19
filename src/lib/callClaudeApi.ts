import { confirmProviderFallback } from '@/components/layout/FallbackConfirmDialog'

/**
 * /api/claude への共通呼び出し。Gemini混雑(503)・クォータ超過(429)時はユーザーに確認の上でOpenAIへ切り替えて再試行する。
 */
export async function callClaudeApi(body: Record<string, unknown>): Promise<Response> {
  const post = (b: Record<string, unknown>) =>
    fetch('/api/claude', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(b),
    })

  const res = await post(body)
  if (res.status === 503 || res.status === 429) {
    const data = await res.clone().json().catch(() => null)
    if (data?.fallbackAvailable) {
      const confirmed = await confirmProviderFallback(data.error)
      if (confirmed) return post({ ...body, forceProvider: 'openai' })
    }
  }
  return res
}
