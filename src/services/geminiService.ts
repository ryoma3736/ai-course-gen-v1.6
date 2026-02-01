
import { GoogleGenAI, Modality } from "@google/genai";
import type { CourseMetadata, Lesson } from '../types';

// Model definitions based on task type guidelines
const SCRIPT_MODEL = 'gemini-3-pro-preview'; // For complex reasoning tasks
const TTS_MODEL = 'gemini-2.5-flash-preview-tts'; // For text-to-speech tasks
const IMAGE_MODEL = 'gemini-3-pro-image-preview'; // For image generation tasks

const handleError = (error: unknown, customMessage: string) => {
    console.error("Error with Gemini API:", error);
    if (error instanceof Error) {
        if (error.message.includes('API key not valid') || error.message.includes('403')) {
           throw new Error('提供されたAPIキーは無効です。設定を確認してください。');
        }
        if (error.message.includes('429')) {
          throw new Error('APIのレート制限を超えました。時間をおいて再試行してください。');
        }
        if (error.message.includes('API returned a text response instead of audio')) {
            throw error;
        }
    }
    throw new Error(customMessage);
}

export const convertToStructuredJSON = async (naturalText: string): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    const prompt = `あなたはコース構成データの整形エキスパートです。
以下の自然言語で書かれたコース構成情報を、正確なJSON形式に変換してください。

**出力JSON形式（厳守）:**
{
  "course_metadata": {
    "course_title": "コースタイトル",
    "course_description": "コースの説明文",
    "specialty_field": "専門分野",
    "avatar": "受講者のペルソナ",
    "profession": "目指す職業・スキル",
    "deliverable": "成果物",
    "primary_goal": "主な学習目標",
    "tone_of_voice": "語り口調"
  },
  "course_structure": [
    {
      "module_key": "Module_1_モジュール名",
      "description": "モジュールの説明",
      "sections": [
        {
          "section_key": "Section_1_セクション名",
          "lessons": [
            {
              "lesson_number": "1.1",
              "lesson_title": "レッスンタイトル",
              "script_length_minutes": "3"
            }
          ]
        }
      ]
    }
  ]
}

**ルール:**
- module_keyは "Module_N_名前" の形式にする
- section_keyは "Section_N_名前" の形式にする
- lesson_numberは "モジュール番号.レッスン番号" (例: "1.1", "2.3")
- script_length_minutesはテキストに記載があればその値を、なければ内容の重さから推定して "2"〜"5" の範囲で設定
- course_metadataの各フィールドはテキストから推測。明示されていない場合は内容から最適な値を生成
- 出力はJSONのみ。前後に説明文やマークダウンのコードブロック記法は付けないこと

**入力テキスト:**
${naturalText}

上記の情報を元に、完全なJSONを出力してください。`;

    const response = await ai.models.generateContent({
      model: SCRIPT_MODEL,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingBudget: 16000 }
      }
    });

    let result = response.text?.trim() ?? '';
    // Strip markdown code fences if present
    result = result.replace(/^```(?:json)?\s*\n?/i, '').replace(/\n?```\s*$/i, '');
    // Validate it's actually JSON
    JSON.parse(result);
    return result;
  } catch (error) {
    handleError(error, 'コース構成の変換に失敗しました。入力内容を確認して再試行してください。');
    return '';
  }
};

export const generateScriptForLesson = async (
  promptTemplate: string,
  courseMetadata: CourseMetadata,
  moduleContext: { name: string; description: string },
  sectionName: string,
  lesson: Lesson,
  instructorName?: string
): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    // Replace placeholders in the template
    let prompt = promptTemplate;
    const placeholders: { [key: string]: string } = {
        '{{instructor_name}}': instructorName || '講師',
        '{{specialty_field}}': courseMetadata.specialty_field,
        '{{profession}}': courseMetadata.profession,
        '{{avatar}}': courseMetadata.avatar,
        '{{tone_of_voice}}': courseMetadata.tone_of_voice,
        '{{course_title}}': courseMetadata.course_title,
        '{{course_description}}': courseMetadata.course_description,
        '{{module_name}}': moduleContext.name,
        '{{module_description}}': moduleContext.description,
        '{{section_name}}': sectionName,
        '{{lesson_title}}': lesson.lesson_title,
        '{{script_length_minutes}}': lesson.script_length_minutes,
    };

    for (const [key, value] of Object.entries(placeholders)) {
        prompt = prompt.replace(new RegExp(key, 'g'), value);
    }

    const response = await ai.models.generateContent({
      model: SCRIPT_MODEL,
      contents: prompt,
      config: {
        // Enable thinking to ensure high-quality pedagogical structure
        thinkingConfig: { thinkingBudget: 16000 }
      }
    });

    return response.text?.trim() ?? '';
  } catch (error) {
    handleError(error, 'スクリプトの生成に失敗しました。後でもう一度お試しください。');
    return '';
  }
};

export const generateAudioFromText = async (script: string, voice: string = 'Kore'): Promise<string> => {
    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const response = await ai.models.generateContent({
            model: TTS_MODEL,
            contents: [{ parts: [{ text: script }] }],
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: {
                        prebuiltVoiceConfig: {
                            voiceName: voice,
                        }
                    }
                }
            },
        });

        // Search for the audio part in candidates
        const parts = response.candidates?.[0]?.content?.parts;
        const part = parts?.find(p => 'inlineData' in p);
        if (part && 'inlineData' in part && part.inlineData?.data) {
            return part.inlineData.data;
        } else {
            const textResponse = response.text?.trim();
            if (textResponse) {
              throw new Error(`APIは音声の代わりにテキスト応答を返しました: "${textResponse}"`);
            }
            throw new Error('API応答に音声データが見つかりませんでした。');
        }
    } catch (error) {
        handleError(error, '音声の生成に失敗しました。TTSモデルが利用できないか、入力が拒否された可能性があります。');
        return '';
    }
};

export const generateImageForLesson = async (
  script: string,
  lessonTitle: string,
  lessonNumber: string
): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const prompt = `以下のレッスンスクリプトの内容を解説する、手書き風のインフォグラフィック画像を1枚生成してください。

スタイル指示:
- 手書きスケッチ / ホワイトボードアート風
- マーカーペン、クレヨン、色鉛筆のテクスチャ
- 親しみやすく、中学生のノートのような雰囲気
- 完璧でなく、ラフな線や手描き感を大切にする
- 背景: 白またはオフホワイトの紙テクスチャ
- 色使い: 黒の輪郭線、黄色/オレンジで強調、青/緑で構造、赤で重要警告
- シンプルな棒人間キャラクター、手描き矢印、吹き出し
- テキストは全て日本語で手書き風に

レッスン: ${lessonNumber} ${lessonTitle}

スクリプト内容:
${script.substring(0, 2000)}

指示: 上記スクリプトの主要概念を視覚的メタファーで表現した、分かりやすい解説画像を生成してください。`;

    const response = await ai.models.generateContent({
      model: IMAGE_MODEL,
      contents: prompt,
      config: { responseModalities: [Modality.IMAGE] }
    });

    const parts = response.candidates?.[0]?.content?.parts;
    const imgPart = parts?.find(p => 'inlineData' in p);
    if (imgPart && 'inlineData' in imgPart && imgPart.inlineData?.data) {
      return imgPart.inlineData.data;
    }
    throw new Error('画像データが返されませんでした。');
  } catch (error) {
    handleError(error, '解説画像の生成に失敗しました。後でもう一度お試しください。');
    return '';
  }
};
