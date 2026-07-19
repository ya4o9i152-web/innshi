import type { Metadata, Viewport } from 'next'
import { Geist } from 'next/font/google'
import './globals.css'
import { Toaster } from '@/components/ui/sonner'
import { FallbackConfirmDialog } from '@/components/layout/FallbackConfirmDialog'

const geist = Geist({ subsets: ['latin'], variable: '--font-sans' })

export const metadata: Metadata = {
  title: '大学院受験対策',
  description: '精神科専門看護師 大学院入試対策アプリ',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja" className={`${geist.variable} h-full`}>
      <body className="min-h-full bg-background">
        {children}
        <Toaster richColors position="top-center" />
        <FallbackConfirmDialog />
      </body>
    </html>
  )
}
