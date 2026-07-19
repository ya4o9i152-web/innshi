import Link from 'next/link'

const demos = [
  { href: '/demo/feedback-v1', label: '★ V1: 大問タブ × スコアバー型', desc: '全問スコアを横スクロールバーで一覧。大問タブで切り替え、アコーディオンに設問プレビュー付き。', group: '英語添削UI改善案' },
  { href: '/demo/feedback-v2', label: '★ V2: ワンカード・ステップ型', desc: '1問ずつ大きなカードで表示。模範解答は「表示する」ボタンで確認。ドット＋← →でナビ。', group: '英語添削UI改善案' },
  { href: '/demo/feedback-v3', label: '★ V3: セクション縦読み型', desc: '大問ごとにカラーヘッダー＋平均スコア。各問は設問プレビュー付きで縦に展開。', group: '英語添削UI改善案' },
  { href: '/demo/a', label: 'A: スコアカード型', desc: '採点結果レポート風。スコア・グレードを大きく表示し、各問をカードで整理。', group: '添削結果表示' },
  { href: '/demo/b', label: 'B: コーチ対話型', desc: 'AIコーチが語りかけるスタイル。吹き出しとアバターでフレンドリーに。', group: '添削結果表示' },
  { href: '/demo/c', label: 'C: カードめくり型', desc: 'フラッシュカード風。問題ごとにカードをめくって答え合わせ。', group: '添削結果表示' },
  { href: '/demo/d', label: 'D: 比較ビュー型', desc: '自分の解答と模範解答を左右/上下で並べて差分を把握しやすく。', group: '添削結果表示' },
  { href: '/demo/e', label: 'E: タイムライン型', desc: '縦スクロールのストーリー進行。得点→良い点→改善点の流れで読む。', group: '添削結果表示' },
  { href: '/demo/review-ab', label: '★ Review-B+A: ダッシュボード＋セッション型', desc: 'Bのダッシュボードをベースに、苦手タグをタップするとAの復習セッションが起動。', group: '復習・分析' },
  { href: '/demo/review-a', label: 'Review-A: 復習セッション型', desc: '苦手タグを選んでセッション開始。1問ずつ理解度をマーキングしながら進む。', group: '復習・分析' },
  { href: '/demo/review-b', label: 'Review-B: ダッシュボード型', desc: 'スコア推移グラフ＋苦手タグ棒グラフ。グラフをタップして演習を絞り込む。', group: '復習・分析' },
  { href: '/demo/review-c', label: 'Review-C: タイムライン型', desc: '日付順の縦タイムライン。🟢🟡🔴で理解度を記録してフィルター復習。', group: '復習・分析' },
]

export default function DemoIndex() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center px-4 py-12">
      <h1 className="text-2xl font-bold mb-2">フィードバック画面デモ</h1>
      <p className="text-sm text-slate-500 mb-8">5つのデザイン案を比較できます</p>
      <div className="w-full max-w-md space-y-5">
        {['英語添削UI改善案', '添削結果表示', '復習・分析'].map(group => (
          <div key={group}>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2 px-1">{group}</p>
            <div className="space-y-2">
              {demos.filter(d => d.group === group).map(d => (
                <Link key={d.href} href={d.href}>
                  <div className="bg-white border rounded-xl px-5 py-4 hover:border-indigo-400 hover:shadow-sm transition-all cursor-pointer">
                    <div className="font-semibold text-sm mb-0.5">{d.label}</div>
                    <div className="text-xs text-slate-500">{d.desc}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
