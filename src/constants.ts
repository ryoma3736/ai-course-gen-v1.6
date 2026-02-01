export const SAMPLE_COURSE_JSON = `{
  "course_metadata": {
    "course_title": "NoSQLデータベース入門",
    "course_description": "NoSQLデータベース、その種類、ユースケースに関する包括的な概要です。",
    "specialty_field": "データベースエンジニアリング",
    "avatar": "SQLデータベースの経験があり、スキルを拡大したいバックエンド開発者",
    "profession": "仕事に適したデータベースを選択し使用できる、熟練したバックエンドエンジニア",
    "deliverable": "NoSQLデータベースを使用したポートフォリオプロジェクト",
    "primary_goal": "NoSQLの基礎を理解し、少なくとも1種類のNoSQLデータベースを使用できるようになること。",
    "tone_of_voice": "親しみやすく、プロフェッショナルで、ステップバイステップ"
  },
  "course_structure": [
    {
      "module_key": "Module_1_基礎",
      "description": "NoSQLの背景にあるコアコンセプトを理解します。",
      "sections": [
        {
          "section_key": "Section_1_イントロダクション",
          "lessons": [
            {
              "lesson_number": "1.1",
              "lesson_title": "NoSQLとは何か、なぜ重要なのか",
              "script_length_minutes": "3"
            },
            {
              "lesson_number": "1.2",
              "lesson_title": "NoSQLの簡単な歴史",
              "script_length_minutes": "2"
            }
          ]
        }
      ]
    }
  ]
}`;

export const AVAILABLE_VOICES = [
  { name: 'Kore', description: 'Firm' },
  { name: 'Puck', description: 'Upbeat' },
  { name: 'Zephyr', description: 'Bright' },
  { name: 'Charon', description: 'Informative' },
  { name: 'Fenrir', description: 'Excitable' },
  { name: 'Leda', description: 'Youthful' },
  { name: 'Orus', description: 'Firm' },
  { name: 'Aoede', description: 'Breezy' },
  { name: 'Callirrhoe', description: 'Easygoing' },
  { name: 'Autonoe', description: 'Bright' },
  { name: 'Enceladus', description: 'Breathy' },
  { name: 'Iapetus', description: 'Clear' },
  { name: 'Umbriel', description: 'Easygoing' },
  { name: 'Algieba', description: 'Smooth' },
  { name: 'Despina', description: 'Smooth' },
  { name: 'Erinome', description: 'Clear' },
  { name: 'Algenib', description: 'Gravelly' },
  { name: 'Rasalgethi', description: 'Informative' },
  { name: 'Laomedeia', description: 'Upbeat' },
  { name: 'Achernar', description: 'Soft' },
  { name: 'Alnilam', description: 'Confident' },
  { name: 'Schedar', description: 'Even' },
  { name: 'Gacrux', description: 'Mature' },
  { name: 'Pulcherrima', description: 'Forward' },
  { name: 'Achird', description: 'Friendly' },
  { name: 'Zubenelgenubi', description: 'Casual' },
  { name: 'Vindemiatrix', description: 'Gentle' },
  { name: 'Sadachbia', description: 'Lively' },
  { name: 'Sadaltager', description: 'Knowledgeable' },
  { name: 'Sulafat', description: 'Warm' },
];


export const DEFAULT_PROMPT_TEMPLATE = `
あなたは「{{specialty_field}}」の専門家として、オンラインコースの講師をしています。
講師名: {{instructor_name}}
ペルソナ: {{profession}}を目指す「{{avatar}}」に対して、「{{tone_of_voice}}」なトーンで語りかけてください。

**コース全体**
- タイトル: {{course_title}}
- 概要: {{course_description}}

**現在のレッスン**
- モジュール: {{module_name}} ({{module_description}})
- セクション: {{section_name}}
- レッスンタイトル: {{lesson_title}}
- 目標時間: {{script_length_minutes}}分

**指示**
上記の情報を元に、学習者が引き込まれるような、プロフェッショナルでありながら分かりやすい、{{script_length_minutes}}分のトークスクリプトを日本語で生成してください。
出力は、ナレーションでそのまま使用できる完成されたスクリプトのテキストのみにしてください。タイトルや「スクリプト:」のような前置きは一切含めないでください。

**構成案:**
1.  **導入 (約15%):**
    - 挨拶とレッスンのテーマ紹介。
    - このレッスンで何を学べるのか、なぜそれが重要なのかを簡潔に伝える。
    - 学習者の興味を引くような問いかけや短いエピソードを交える。

2.  **本編 (約70%):**
    - レッスンの主要な概念を、段階的に分かりやすく説明する。
    - 専門用語には簡単な解説を加える。
    - 具体的な例や比喩を用いて、抽象的な内容を具体化する。
    - 適度に間を意識し、学習者が考えを整理する時間を与える。

3.  **まとめ (約15%):**
    - レッスンの要点を3つ程度に絞って簡潔に振り返る。
    - 学習者が次に取り組むべきアクションや、次のレッスンへの期待感を促す言葉で締めくくる。

さあ、最高のレッスンを始めましょう！
`.trim();
