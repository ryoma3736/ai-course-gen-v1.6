import React, { useState } from 'react';
import { SAMPLE_COURSE_JSON } from '../constants';
import { convertToStructuredJSON } from '../services/geminiService';
import Spinner from './Spinner';
import { GenerateIcon } from './icons/Icons';

interface CourseStructureInputProps {
  value: string;
  onChange: (value: string) => void;
  onLoad: () => void;
  error: string | null;
}

const CourseStructureInput: React.FC<CourseStructureInputProps> = ({ value, onChange, onLoad, error }) => {
  const [isConverting, setIsConverting] = useState(false);
  const [convertError, setConvertError] = useState<string | null>(null);

  const handleAIConvert = async () => {
    if (!value.trim()) return;
    setIsConverting(true);
    setConvertError(null);
    try {
      const json = await convertToStructuredJSON(value);
      if (json) {
        // Pretty-print the JSON
        onChange(JSON.stringify(JSON.parse(json), null, 2));
      }
    } catch (err) {
      setConvertError(err instanceof Error ? err.message : '変換に失敗しました。');
    } finally {
      setIsConverting(false);
    }
  };

  const isLikelyJSON = value.trim().startsWith('{');

  return (
    <div className="bg-gray-800 rounded-lg shadow-lg p-6 h-full flex flex-col">
      <h2 className="text-lg font-semibold text-white mb-2">コース構成を入力</h2>
      <p className="text-sm text-gray-400 mb-4">
        自然言語でコース構成を書いて「AIで整形」を押すか、JSONを直接貼り付けてください。
      </p>
      <textarea
        className="w-full flex-1 min-h-[400px] bg-gray-900 text-gray-300 font-mono text-sm p-4 rounded-md border border-gray-700 focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-colors resize-none"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={SAMPLE_COURSE_JSON}
        spellCheck="false"
        aria-label="Course Structure Input"
      />
      {(error || convertError) && (
        <p className="mt-2 text-sm text-red-400">{convertError || error}</p>
      )}
      <div className="mt-4 flex gap-3">
        {!isLikelyJSON && value.trim().length > 0 && (
          <button
            onClick={handleAIConvert}
            disabled={isConverting}
            className="flex-1 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-700 text-white font-bold py-3 px-4 rounded-lg transition-all duration-200 ease-in-out flex items-center justify-center space-x-2 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-purple-500 shadow-lg shadow-purple-500/20 disabled:shadow-none"
          >
            {isConverting ? <Spinner /> : <GenerateIcon />}
            <span>{isConverting ? 'AIで整形中...' : 'AIで整形'}</span>
          </button>
        )}
        <button
          onClick={onLoad}
          disabled={isConverting}
          className="flex-1 bg-cyan-600 hover:bg-cyan-700 disabled:bg-gray-700 text-white font-bold py-3 px-4 rounded-lg transition-all duration-200 ease-in-out flex items-center justify-center space-x-2 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-cyan-500 disabled:opacity-50"
        >
          <span>コース構成を読み込む</span>
        </button>
      </div>
    </div>
  );
};

export default CourseStructureInput;
