
import React, { useState } from 'react';
import { useAudio } from '../contexts/AudioContext';
import JSZip from 'jszip';
import { pcmToMp3, triggerDownload, sanitizeFilename, base64ToPngBlob } from '../utils/audioUtils';
import Spinner from './Spinner';
import { DownloadIcon, SettingsIcon } from './icons/Icons';
import { useSettings } from '../contexts/SettingsContext';
import { AVAILABLE_VOICES } from '../constants';
import { CourseStructure } from '../types';

interface HeaderProps {
  onSettingsClick: () => void;
  courseData: CourseStructure | null;
}

const generateTableOfContents = (courseData: CourseStructure, instructorName?: string): string => {
  let toc = `コースタイトル: ${courseData.course_metadata.course_title}\n`;
  if (instructorName) {
    toc += `講師: ${instructorName}\n`;
  }
  toc += `\nコース概要: ${courseData.course_metadata.course_description}\n\n`;
  toc += '---\n\n';

  courseData.course_structure.forEach(module => {
    const moduleName = module.module_key.split('_').slice(1).join(' ');
    toc += `${moduleName}\n`;
    toc += `  概要: ${module.description}\n\n`;

    module.sections.forEach(section => {
      const sectionName = section.section_key.split('_').slice(1).join(' ');
      toc += `  ${sectionName}\n`;

      section.lessons.forEach(lesson => {
        toc += `    ${lesson.lesson_number} ${lesson.lesson_title}\n`;
      });
      toc += '\n';
    });
  });

  return toc;
}


const Header: React.FC<HeaderProps> = ({ onSettingsClick, courseData }) => {
  const { audioCollection } = useAudio();
  const [isZipping, setIsZipping] = useState(false);
  const [zipError, setZipError] = useState<string | null>(null);
  const { globalVoice, setGlobalVoice, instructorName, setInstructorName } = useSettings();

  const handleDownloadAll = async () => {
    if (audioCollection.size === 0 || !courseData) return;

    setIsZipping(true);
    setZipError(null);
    try {
      const zip = new JSZip();

      const tableOfContents = generateTableOfContents(courseData, instructorName);
      zip.file("00_目次_コース構成.txt", tableOfContents);

      audioCollection.forEach((info) => {
        const moduleFolderName = sanitizeFilename(info.moduleName);
        const sectionFolderName = sanitizeFilename(info.sectionName);

        // Detailed filename: [Number]_[Title]_[Voice]
        const voiceTag = info.voice ? `_${info.voice}` : '';
        const baseFilename = `${sanitizeFilename(info.lessonNumber + '_' + info.lessonTitle)}${voiceTag}`;

        const folder = zip.folder(moduleFolderName)?.folder(sectionFolderName);
        if (folder) {
          // Add script file
          folder.file(`${baseFilename}.txt`, info.script);

          // Add audio file only if it exists
          if (info.audioData) {
            const mp3Blob = pcmToMp3(info.audioData);
            folder.file(`${baseFilename}.mp3`, mp3Blob);
          }

          // Add image file only if it exists
          if (info.imageData) {
            const imgBlob = base64ToPngBlob(info.imageData);
            folder.file(`${baseFilename}_解説.png`, imgBlob);
          }
        }
      });

      const zipBlob = await zip.generateAsync({ type: 'blob', compression: "DEFLATE" });
      const courseTitle = courseData.course_metadata.course_title;
      const zipFilename = courseTitle ? `${sanitizeFilename(courseTitle)}_コンテンツ一括.zip` : 'course_content_full.zip';
      triggerDownload(zipBlob, zipFilename);

    } catch (err) {
      const message = err instanceof Error ? err.message : 'ZIPファイルの作成に失敗しました。';
      setZipError(message);
      console.error("Zipping error:", message);
    } finally {
      setIsZipping(false);
    }
  };

  return (
    <header className="bg-gray-800/50 backdrop-blur-sm shadow-md sticky top-0 z-50 border-b border-gray-700">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center space-x-3">
            <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-cyan-400"><path d="M12 2a10 10 0 1 0 10 10c0-4.42-2.87-8.14-6.84-9.43" /><path d="m14 6-4.25 4.25a2.12 2.12 0 0 0 0 3L14 18" /><path d="m18 12-4.25 4.25a2.12 2.12 0 0 1-3 0L6 12" /></svg>
            <div className="hidden sm:block">
              <h1 className="text-xl font-bold text-gray-100">
                AIコースジェネレーター
              </h1>
              <div className="flex items-center space-x-2">
                <span className="flex h-1.5 w-1.5 rounded-full bg-cyan-400 animate-pulse"></span>
                <p className="text-[9px] text-cyan-400 uppercase tracking-widest font-bold">v1.6 | Gemini 3 Pro + Thinking</p>
              </div>
            </div>
          </div>
          <div className="flex items-center space-x-4">
             <button
                onClick={onSettingsClick}
                className="p-2 bg-gray-700 rounded-full text-gray-300 hover:bg-gray-600 hover:text-white transition-colors"
                title="プロンプト設定"
              >
                <SettingsIcon />
              </button>
             <div className="hidden md:flex items-center">
              <label htmlFor="instructor-name" className="text-xs font-medium text-gray-400 mr-2">講師名:</label>
              <input
                id="instructor-name"
                type="text"
                value={instructorName}
                onChange={(e) => setInstructorName(e.target.value)}
                placeholder="例: 山田太郎"
                className="bg-gray-700 border border-gray-600 text-white text-xs rounded-lg focus:ring-cyan-500 focus:border-cyan-500 block p-1.5 w-28 placeholder-gray-500"
                title="講師名を入力"
              />
            </div>
             <div className="hidden md:flex items-center">
              <label htmlFor="global-voice" className="text-xs font-medium text-gray-400 mr-2">標準音声:</label>
              <select
                id="global-voice"
                value={globalVoice}
                onChange={(e) => setGlobalVoice(e.target.value)}
                className="bg-gray-700 border border-gray-600 text-white text-xs rounded-lg focus:ring-cyan-500 focus:border-cyan-500 block p-1.5 w-32"
                title="デフォルトの音声を選択"
              >
                {AVAILABLE_VOICES.map(voice => (
                  <option key={voice.name} value={voice.name}>
                    {voice.name}
                  </option>
                ))}
              </select>
            </div>
            {audioCollection.size > 0 && (
              <button
                onClick={handleDownloadAll}
                disabled={isZipping}
                className="bg-cyan-600 hover:bg-cyan-700 text-white font-bold py-2 px-4 rounded-lg transition-all duration-200 ease-in-out flex items-center justify-center space-x-2 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed text-sm shadow-lg shadow-cyan-500/20"
              >
                {isZipping ? <Spinner /> : <DownloadIcon />}
                <span>ZIPで保存</span>
              </button>
            )}
            {zipError && <p className="text-xs text-red-400 absolute top-16 right-4 bg-gray-900 p-2 rounded border border-red-500">{zipError}</p>}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
