export const englishFeedbackMock = {
  score: 6,
  feedback_good: '英語の専門用語に対する理解度が高く、看護師の役割については非常に優れた解答ができています。',
  feedback_improve: '下線部和訳では語句の取りこぼしが目立ちます。未回答の設問を重点的に復習してください。',
  weak_tags: ['下線部和訳', '要約', 'リスクファクター'],
  flashcards: [
    { term: 'osteoblast', definition: '骨芽細胞。骨形成を担い、コラーゲンを分泌して骨基質を形成する。' },
    { term: 'osteoclast', definition: '破骨細胞。骨吸収を担う多核細胞。酸とプロテアーゼで骨を溶解する。' },
    { term: 'remodeling', definition: '骨リモデリング。古い骨を吸収し新しい骨に置き換える生理的プロセス。' },
  ],
  passage_transcript: `【大問Ⅰ】
Introduction
Osteoporosis is a chronic condition characterized by excessive bone loss. It may be triggered by various etiologies. For example, primary osteoporosis occurs with aging, whereas secondary osteoporosis occurs when the condition is caused by another disease or medical treatment. Complications of osteoporosis can include fractures—especially of the hip and spine.

Nursing Diagnosis
Some nursing diagnoses which might be appropriate for patients with a medical diagnosis of osteoporosis include impaired mobility if a limited range of motion is present, deficient knowledge, imbalanced nutrition, risk for falls, and risk for injury.

Causes
Osteoporosis involves the process of osteoblast and osteoclast function. In primary osteoporosis, osteoblast activity slows while osteoclast activity. Normally, these two functions are balanced but become imbalanced with aging due to changes in hormones. Secondary osteoporosis can occur due to prescribed glucocorticoids.

Risk Factors
Multiple factors increase the risk of developing osteoporosis. Risk factors for osteoporosis include belonging to a certain ethnic group (Caucasian, Asian), increased age, having a small body frame, having a family history of osteoporosis, gender (with females at higher risk than males), smoking, and alcohol use.

【大問Ⅱ】
Climate change poses significant threats to human health through various pathways. Rising temperatures contribute to increased frequency and severity of heat waves, which can lead to heat-related illnesses and deaths. Changes in precipitation patterns affect the spread of vector-borne diseases such as malaria and dengue fever. Air pollution, exacerbated by climate change, increases the burden of respiratory and cardiovascular diseases.`,

  questions: [
    {
      number: '問題Ⅰ-1-(1)',
      score: 6,
      question: '下線部①～⑤を和訳せよ。',
      underlined_text: 'Osteoporosis involves the process of osteoblast and osteoclast function.',
      user_answer: '骨粗鬆症は骨芽細胞と破骨細胞の機能の過程を含む。',
      model_answer: '骨粗鬆症は骨芽細胞と破骨細胞の機能のプロセスに関与している。',
      feedback_good: '基本的な訳ができており、専門用語の理解も正確です。',
      feedback_improve: '「involves」は「含む」より「関与する・伴う」が自然です。',
    },
    {
      number: '問題Ⅰ-1-(2)',
      score: 5,
      question: 'この患者に適切な看護診断を2つ挙げ、その根拠を述べよ。',
      underlined_text: '',
      user_answer: '転倒リスク、知識不足。骨粗鬆症により骨折しやすく、疾患の理解が必要なため。',
      model_answer: '①転倒転落リスク状態：骨密度低下による骨折リスク増大。②慢性疼痛：骨折・圧迫骨折に伴う持続的疼痛。',
      feedback_good: '転倒リスクの選択と根拠は正確です。',
      feedback_improve: '知識不足より慢性疼痛の優先度が高く、根拠もより具体的に述べる必要があります。',
    },
    {
      number: '問題Ⅰ-1-(3)',
      score: 7,
      question: '骨粗鬆症の病態生理を骨リモデリングの観点から説明せよ。',
      underlined_text: '',
      user_answer: '骨芽細胞と破骨細胞のバランスが崩れ、骨吸収が骨形成を上回ることで骨密度が低下する。加齢やホルモン変化が一次性の原因となり、ステロイドが二次性の原因となる。',
      model_answer: '骨リモデリングにおいて骨芽細胞の活性低下と破骨細胞の活性亢進が生じる。一次性ではⅠ型（閉経後エストロゲン低下）とⅡ型（老人性）に分類。二次性ではグルコルチコイドが骨芽細胞アポトーシスを促進し骨形成を抑制する。',
      feedback_good: '基本的な機序を正確に理解しています。一次性・二次性の区別もできています。',
      feedback_improve: 'Ⅰ型・Ⅱ型の具体的分類と、グルコルチコイドの作用機序（アポトーシス促進）を加えるとより完全です。',
    },
    {
      number: '問題Ⅰ-1-(4)',
      score: 0,
      question: 'リスクファクターを本文から3つ挙げ、それぞれの臨床的意義を述べよ。',
      underlined_text: '',
      user_answer: '（未回答）',
      model_answer: '①人種（白人・アジア系）：遺伝的要因により骨密度が低い傾向。②家族歴：遺伝的素因を示す重要なリスク指標。③低体重・小柄な体格：骨量の絶対量が少ない。',
      feedback_good: '',
      feedback_improve: '未回答。リスクファクターは本文に明記されており、必ず拾えるようにしてください。',
    },
    {
      number: '問題Ⅰ-1-(5)',
      score: 0,
      question: '骨折予防のための患者教育について、看護師の立場から具体的に述べよ。',
      underlined_text: '',
      user_answer: '（未回答）',
      model_answer: '体重負荷運動の奨励、カルシウム・ビタミンD摂取指導、禁煙・節酒指導、転倒予防環境整備、定期的な骨密度測定の促進。',
      feedback_good: '',
      feedback_improve: '未回答。患者教育の実践的内容を重点的に復習してください。',
    },
    {
      number: '問題Ⅰ-2',
      score: 0,
      question: 'パッセージ全体を100字以内の日本語で要約せよ。',
      underlined_text: '',
      user_answer: '（未回答）',
      model_answer: '骨粗鬆症は骨量減少による骨折リスクが高い慢性疾患で、一次性（加齢・閉経後）と二次性（ステロイド等）に分類される。看護診断・原因・リスクファクターを総合的に把握することが重要である。',
      feedback_good: '',
      feedback_improve: '要約は必ず記述すること。主要事項（定義・分類・合併症・リスク）を簡潔にまとめてください。',
    },
    {
      number: '問題Ⅰ-3',
      score: 10,
      question: '看護師がケアチームの一員としてどのような役割を担うか、本文を踏まえて述べよ。',
      underlined_text: '',
      user_answer: '看護師は患者教育、投薬管理、転倒予防プログラムの実施、多職種チームとの調整・連携などの役割を担う。また地域連携においても中心的な役割を果たす。',
      model_answer: '看護師はケアチームのコーディネーターとして、患者教育・薬物療法管理・転倒予防・多職種連携（薬剤師・栄養士・理学療法士等）を統合的に担う。',
      feedback_good: '非常に包括的かつ論理的な解答です。多職種連携の視点も的確に含まれています。',
      feedback_improve: '完璧な解答です。この水準を他の設問でも発揮してください。',
    },
    {
      number: '問題Ⅱ-1',
      score: 2,
      question: '下線部を和訳せよ。',
      underlined_text: 'Climate change poses significant threats to human health through various pathways.',
      user_answer: '気候変動は人々の健康にさまざまな脅威をもたらす。',
      model_answer: '気候変動は様々な経路を通じて人の健康に重大な脅威をもたらす。',
      feedback_good: '大意は取れています。',
      feedback_improve: '「pathways（経路を通じて）」と「significant（重大な）」の訳が不十分です。',
    },
    {
      number: '問題Ⅱ-2',
      score: 8,
      question: '気候変動が人の健康に与える影響を3点述べよ。',
      underlined_text: '',
      user_answer: '熱中症の増加、感染症の拡大、精神的健康への影響',
      model_answer: '①熱波による熱中症・死亡リスク増加、②蚊媒介感染症（マラリア・デング熱）の分布拡大、③大気汚染悪化による呼吸器・循環器疾患増加',
      feedback_good: '3点を正確に挙げており、内容も正確です。',
      feedback_improve: '感染症の種類（蚊媒介）と大気汚染の具体的影響を明示するとより完全です。',
    },
    {
      number: '問題Ⅱ-3',
      score: 7,
      question: '看護師として気候変動に関連する健康問題にどう対応するか述べよ。',
      underlined_text: '',
      user_answer: '患者への熱中症予防教育、感染症サーベイランスへの参加、地域住民との連携を行う。',
      model_answer: '個別患者への予防教育・ハイリスク者の早期同定、地域での健康啓発活動、政策提言への専門的知見の提供、多職種連携による包括的な対応。',
      feedback_good: '個別・地域レベルの介入を具体的に記述できています。',
      feedback_improve: '政策・システムレベルへの関与（専門看護師としての社会的役割）を加えるとより完全です。',
    },
  ],
}
