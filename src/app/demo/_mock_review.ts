export interface MockExercise {
  id: string
  date: string
  category: string
  questionPreview: string
  score: number
  weakTags: string[]
  userAnswer: string
  modelAnswer: string
  feedbackGood: string
  feedbackImprove: string
  subQuestions: {
    number: string
    score: number
    userAnswer: string
    modelAnswer: string
    feedbackGood: string
    feedbackImprove: string
  }[]
}

export const mockExercises: MockExercise[] = [
  {
    id: '1',
    date: '2026-04-28',
    category: '精神疾患の理解',
    questionPreview: '骨粗鬆症の病態生理と分類について述べよ',
    score: 7,
    weakTags: ['骨リモデリング', 'グルコルチコイド'],
    userAnswer: '骨粗鬆症は慢性的な骨量減少を特徴とする疾患であり、一次性と二次性に分類される。',
    modelAnswer: '骨リモデリングにおける骨芽細胞の活性低下と破骨細胞の活性亢進が生じる。一次性では閉経後エストロゲン低下（Ⅰ型）または老人性（Ⅱ型）が主因。二次性ではグルコルチコイドが骨芽細胞アポトーシスを促進し骨形成を抑制する。',
    feedbackGood: '一次性・二次性の分類を正確に理解できています。',
    feedbackImprove: 'Ⅰ型・Ⅱ型の区別とグルコルチコイドの具体的作用機序を加えると完成度が高まります。',
    subQuestions: [
      { number: '問Ⅰ-1', score: 8, userAnswer: '骨粗鬆症は骨量減少と骨微細構造の劣化により骨折リスクが増大する疾患。', modelAnswer: '骨粗鬆症は骨密度の低下と骨微細構造の劣化による骨強度低下を特徴とし、大腿骨頸部・脊椎・橈骨遠位端骨折リスクが増大する。', feedbackGood: '骨折リスクと関連付けて説明できています。', feedbackImprove: '具体的な骨折部位の列挙が不足しています。' },
      { number: '問Ⅰ-2', score: 6, userAnswer: '骨芽細胞の活動が低下し破骨細胞との均衡が崩れる。', modelAnswer: '骨芽細胞の骨形成と破骨細胞の骨吸収のバランスが崩れ、特に閉経後はエストロゲン低下による破骨細胞活性亢進が主因となる。', feedbackGood: '骨芽細胞・破骨細胞の関係を理解できています。', feedbackImprove: 'エストロゲンとの関連を明示するとより完全な解答になります。' },
    ],
  },
  {
    id: '2',
    date: '2026-05-02',
    category: '看護介入・治療的コミュニケーション',
    questionPreview: '骨粗鬆症患者の看護診断と根拠を述べよ',
    score: 6,
    weakTags: ['看護診断の根拠', '転倒リスク'],
    userAnswer: '転倒リスク、慢性疼痛、身体可動性障害、知識不足などが主な看護診断として挙げられる。',
    modelAnswer: '①転倒転落リスク状態（骨密度低下・バランス障害）、②慢性疼痛（椎体圧迫骨折）、③身体可動性障害（疼痛・廃用）、④知識不足（疾患・薬物療法）。各診断に病態との関連を根拠として示す。',
    feedbackGood: '主要な看護診断を網羅的に列挙できています。',
    feedbackImprove: '各診断の根拠（病態との関連）を簡潔に示すと論理的な解答になります。',
    subQuestions: [
      { number: '問Ⅱ-1', score: 7, userAnswer: '転倒リスク：骨密度低下により骨折しやすい状態。', modelAnswer: '転倒転落リスク状態：骨密度低下・疼痛による姿勢異常・バランス障害が複合的に転倒リスクを高める。', feedbackGood: '骨密度との関連を示せています。', feedbackImprove: '疼痛・バランス障害との複合要因も記述するとより完全です。' },
      { number: '問Ⅱ-2', score: 5, userAnswer: '患者に薬の飲み方を説明する。', modelAnswer: '薬物療法（ビスホスホネート等）の内服指導、カルシウム・ビタミンD摂取の栄養指導、転倒予防環境整備を系統的に行う。', feedbackGood: '薬の説明という介入の方向性は正しいです。', feedbackImprove: '具体的な薬剤名と多角的な介入（栄養・環境）を記述してください。' },
    ],
  },
  {
    id: '3',
    date: '2026-05-05',
    category: '薬物療法・副作用',
    questionPreview: 'グルコルチコイド長期投与患者の看護について述べよ',
    score: 5,
    weakTags: ['グルコルチコイド', '副作用モニタリング'],
    userAnswer: 'グルコルチコイドは副作用として骨粗鬆症を引き起こすことがあるため、骨密度の測定が必要である。',
    modelAnswer: 'グルコルチコイドは骨芽細胞のアポトーシス促進・骨形成抑制・カルシウム吸収阻害により骨粗鬆症を誘発する。看護として骨密度測定・ビスホスホネート予防投与・転倒リスク評価・感染徴候モニタリングを行う。',
    feedbackGood: '骨密度測定の必要性を認識できています。',
    feedbackImprove: '機序の詳述と多面的な看護介入（感染・血糖・精神症状）の記述が不足しています。',
    subQuestions: [],
  },
  {
    id: '4',
    date: '2026-05-07',
    category: '精神疾患の理解',
    questionPreview: '統合失調症の陽性症状・陰性症状を説明し、看護上の課題を述べよ',
    score: 8,
    weakTags: ['陰性症状への介入'],
    userAnswer: '陽性症状は幻覚・妄想・興奮、陰性症状は感情鈍麻・意欲低下・思考の貧困。看護では薬物療法の支援と環境調整が重要。',
    modelAnswer: '陽性症状（幻覚・妄想・解体した思考）は抗精神病薬で改善しやすいが、陰性症状（感情鈍麻・無為・社会的引きこもり）は難治性で看護介入が重要。具体的にはリカバリー志向の関わり・社会参加支援・家族心理教育を行う。',
    feedbackGood: '陽性・陰性症状の区別と基本的な看護の方向性を正確に述べられています。',
    feedbackImprove: '陰性症状への具体的介入（リカバリー・社会参加支援）の記述を充実させてください。',
    subQuestions: [],
  },
  {
    id: '5',
    date: '2026-05-09',
    category: '看護介入・治療的コミュニケーション',
    questionPreview: '治療的コミュニケーションの原則を述べ、具体例を示せ',
    score: 9,
    weakTags: [],
    userAnswer: '共感・積極的傾聴・開かれた質問・沈黙の活用が原則。「それは辛かったですね」と共感し、「その気持ちについてもう少し聞かせてください」と開かれた質問を用いる。',
    modelAnswer: '治療的コミュニケーションの原則：①共感的理解、②積極的傾聴、③開かれた質問、④沈黙の活用、⑤自己開示の抑制。例：「それはとても辛い経験でしたね（共感）。もう少し詳しく聞かせていただけますか（開かれた質問）」。',
    feedbackGood: '原則と具体例を的確に結びつけて説明できています。非常に完成度の高い解答です。',
    feedbackImprove: '自己開示の抑制という観点も加えるとより完全です。',
    subQuestions: [],
  },
]

// スコア推移データ（グラフ用）
export const scoreHistory = mockExercises.map(e => ({
  date: e.date,
  score: e.score,
  label: e.date.slice(5), // "04-28" など
}))

// 苦手タグ集計
export const tagFrequency = mockExercises
  .flatMap(e => e.weakTags)
  .reduce((acc, tag) => {
    acc[tag] = (acc[tag] ?? 0) + 1
    return acc
  }, {} as Record<string, number>)

export const topTags = Object.entries(tagFrequency)
  .sort((a, b) => b[1] - a[1])
