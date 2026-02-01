import React, { useState, useEffect, useCallback } from 'react';
import { useSettings } from '../contexts/SettingsContext';
import { DEFAULT_PROMPT_TEMPLATE } from '../constants';

interface CharacterSettingsProps {
  isOpen: boolean;
  onClose: () => void;
}

const CharacterSettings: React.FC<CharacterSettingsProps> = ({ isOpen, onClose }) => {
  const { promptTemplate, setPromptTemplate } = useSettings();
  const [localTemplate, setLocalTemplate] = useState(promptTemplate);

  useEffect(() => {
    if (isOpen) {
      setLocalTemplate(promptTemplate);
    }
  }, [isOpen, promptTemplate]);

  const handleSave = () => {
    setPromptTemplate(localTemplate);
    onClose();
  };

  const handleReset = () => {
    setLocalTemplate(DEFAULT_PROMPT_TEMPLATE);
  }

  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      onClose();
    }
  }, [onClose]);

  useEffect(() => {
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    } else {
      window.removeEventListener('keydown', handleKeyDown);
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, handleKeyDown]);


  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 transition-opacity"
      onClick={onClose}
    >
      <div
        className="bg-gray-800 rounded-xl shadow-2xl w-full max-w-2xl transform transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 border-b border-gray-700 flex justify-between items-center">
          <h2 className="text-xl font-bold text-white">キャラクター設定（プロンプトテンプレート）</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white">&times;</button>
        </div>
        <div className="p-6">
          <p className="text-sm text-gray-400 mb-4">
            ここで定義されたテンプレートが、各レッスンのスクリプトを生成する際のAIへの指示となります。プレースホルダー (例: <code>{'{{lesson_title}}'}</code>) は、実際のレッスンデータに置き換えられます。
          </p>
          <textarea
            className="w-full h-96 bg-gray-900 text-gray-300 font-mono text-sm p-4 rounded-md border border-gray-700 focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-colors"
            value={localTemplate}
            onChange={(e) => setLocalTemplate(e.target.value)}
            spellCheck="false"
          />
        </div>
        <div className="px-6 py-4 bg-gray-800/50 flex justify-between items-center">
            <button
                onClick={handleReset}
                className="text-sm text-gray-400 hover:text-white transition-colors"
            >
                デフォルトにリセット
            </button>
            <div className="flex space-x-4">
            <button
                onClick={onClose}
                className="bg-gray-600 hover:bg-gray-500 text-white font-bold py-2 px-4 rounded-lg transition-colors"
            >
                キャンセル
            </button>
            <button
                onClick={handleSave}
                className="bg-cyan-600 hover:bg-cyan-700 text-white font-bold py-2 px-4 rounded-lg transition-colors"
            >
                保存して閉じる
            </button>
            </div>
        </div>
      </div>
    </div>
  );
};

export default CharacterSettings;
