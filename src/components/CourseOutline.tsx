
import React, { useState, useCallback, useRef } from 'react';
import { CourseStructure, Lesson } from '../types';
import ModuleCard from './ModuleCard';
import { useAudio } from '../contexts/AudioContext';
import { useSettings } from '../contexts/SettingsContext';
import { generateScriptForLesson, generateAudioFromText, generateImageForLesson } from '../services/geminiService';
import Spinner from './Spinner';
import { GenerateIcon, PlayIcon, PauseIcon, ImageIcon } from './icons/Icons';

interface CourseOutlineProps {
  courseData: CourseStructure | null;
}

const CourseOutline: React.FC<CourseOutlineProps> = ({ courseData }) => {
  const { audioCollection, addAudio } = useAudio();
  const { promptTemplate, globalVoice, instructorName } = useSettings();

  const [isBulkGeneratingScripts, setIsBulkGeneratingScripts] = useState(false);
  const [isBulkGeneratingAudio, setIsBulkGeneratingAudio] = useState(false);
  const [isBulkGeneratingImages, setIsBulkGeneratingImages] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });

  // Pause control via ref so the async loop can check it synchronously
  const isPausedRef = useRef(false);
  const [isPaused, setIsPaused] = useState(false);

  const togglePause = useCallback(() => {
    isPausedRef.current = !isPausedRef.current;
    setIsPaused(prev => !prev);
  }, []);

  const waitWhilePaused = useCallback(async () => {
    while (isPausedRef.current) {
      await new Promise(resolve => setTimeout(resolve, 300));
    }
  }, []);

  const getAllLessons = useCallback(() => {
    if (!courseData) return [];
    const lessons: { lesson: Lesson; module: { name: string; description: string }; sectionName: string }[] = [];
    courseData.course_structure.forEach(module => {
      const moduleName = module.module_key.split('_').slice(1).join(' ');
      module.sections.forEach(section => {
        const sectionName = section.section_key.split('_').slice(1).join(' ');
        section.lessons.forEach(lesson => {
          lessons.push({ lesson, module: { name: moduleName, description: module.description }, sectionName });
        });
      });
    });
    return lessons;
  }, [courseData]);

  const handleBulkGenerateScripts = async () => {
    const lessons = getAllLessons();
    if (lessons.length === 0) return;

    setIsBulkGeneratingScripts(true);
    isPausedRef.current = false;
    setIsPaused(false);
    setProgress({ current: 0, total: lessons.length });

    for (let i = 0; i < lessons.length; i++) {
      await waitWhilePaused();

      const { lesson, module, sectionName } = lessons[i];
      const lessonId = `${module.name}-${sectionName}-${lesson.lesson_number}`;

      if (audioCollection.get(lessonId)?.script) {
        setProgress(prev => ({ ...prev, current: i + 1 }));
        continue;
      }

      try {
        const script = await generateScriptForLesson(promptTemplate, courseData!.course_metadata, module, sectionName, lesson, instructorName);
        addAudio(lessonId, {
          script,
          lessonTitle: lesson.lesson_title,
          lessonNumber: lesson.lesson_number,
          sectionName: sectionName,
          moduleName: module.name,
        });
      } catch (err) {
        console.error(`Failed to generate script for ${lessonId}:`, err);
      }
      setProgress(prev => ({ ...prev, current: i + 1 }));
    }
    setIsBulkGeneratingScripts(false);
    setIsPaused(false);
    isPausedRef.current = false;
  };

  const handleBulkGenerateAudio = async () => {
    const lessons = getAllLessons();
    if (lessons.length === 0) return;

    setIsBulkGeneratingAudio(true);
    isPausedRef.current = false;
    setIsPaused(false);
    const tasks = lessons.filter(({ lesson, module, sectionName }) => {
      const id = `${module.name}-${sectionName}-${lesson.lesson_number}`;
      const entry = audioCollection.get(id);
      return entry?.script && !entry.audioData;
    });

    setProgress({ current: 0, total: tasks.length });

    for (let i = 0; i < tasks.length; i++) {
      await waitWhilePaused();

      const { lesson, module, sectionName } = tasks[i];
      const lessonId = `${module.name}-${sectionName}-${lesson.lesson_number}`;
      const entry = audioCollection.get(lessonId);

      if (entry?.script) {
        try {
          const audioData = await generateAudioFromText(entry.script, globalVoice);
          addAudio(lessonId, {
            audioData,
            voice: globalVoice
          });
        } catch (err) {
          console.error(`Failed to generate audio for ${lessonId}:`, err);
        }
      }
      setProgress(prev => ({ ...prev, current: i + 1 }));
    }
    setIsBulkGeneratingAudio(false);
    setIsPaused(false);
    isPausedRef.current = false;
  };

  const handleBulkGenerateImages = async () => {
    const lessons = getAllLessons();
    if (lessons.length === 0) return;

    setIsBulkGeneratingImages(true);
    isPausedRef.current = false;
    setIsPaused(false);
    const tasks = lessons.filter(({ lesson, module, sectionName }) => {
      const id = `${module.name}-${sectionName}-${lesson.lesson_number}`;
      const entry = audioCollection.get(id);
      return entry?.script && !entry.imageData;
    });

    setProgress({ current: 0, total: tasks.length });

    for (let i = 0; i < tasks.length; i++) {
      await waitWhilePaused();

      const { lesson, module, sectionName } = tasks[i];
      const lessonId = `${module.name}-${sectionName}-${lesson.lesson_number}`;
      const entry = audioCollection.get(lessonId);

      if (entry?.script) {
        try {
          const imageData = await generateImageForLesson(entry.script, lesson.lesson_title, lesson.lesson_number);
          addAudio(lessonId, { imageData });
        } catch (err) {
          console.error(`Failed to generate image for ${lessonId}:`, err);
        }
      }
      setProgress(prev => ({ ...prev, current: i + 1 }));
    }
    setIsBulkGeneratingImages(false);
    setIsPaused(false);
    isPausedRef.current = false;
  };

  if (!courseData) {
    return (
      <div className="bg-gray-800 rounded-lg shadow-lg p-8 flex flex-col items-center justify-center h-full border border-gray-700 min-h-[400px]">
        <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className="text-gray-700 mb-6"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z"/><path d="M8 7h6"/><path d="M8 11h8"/><path d="M8 15h6"/></svg>
        <h2 className="text-xl font-bold text-gray-400">コース構成が未定義です</h2>
        <p className="text-gray-500 mt-2 text-center max-w-xs">左のエリアにコース構成のJSONを入力して「読み込む」を押してください。</p>
      </div>
    );
  }

  const { course_metadata, course_structure } = courseData;
  const isAnyLoading = isBulkGeneratingScripts || isBulkGeneratingAudio || isBulkGeneratingImages;

  return (
    <div className="space-y-8 pb-20">
      <div className="flex flex-col border-b border-gray-700 pb-6">
        <h2 className="text-3xl font-extrabold text-white tracking-tight">{course_metadata.course_title}</h2>
        <p className="text-gray-400 mt-2 text-lg leading-relaxed">{course_metadata.course_description}</p>
        <div className="flex flex-wrap gap-4 mt-4">
            <span className="px-3 py-1 bg-gray-700 text-cyan-400 text-xs font-bold rounded-full uppercase tracking-widest">{course_metadata.specialty_field}</span>
            <span className="px-3 py-1 bg-gray-700 text-gray-300 text-xs font-bold rounded-full">{course_metadata.tone_of_voice}</span>
        </div>
      </div>

      {/* Progress Overlay (Sticky Feedback) */}
      {isAnyLoading && (
        <div className="fixed bottom-6 right-6 z-50 animate-in fade-in slide-in-from-bottom-4 duration-300">
          <div className="bg-gray-800 border border-cyan-500 p-4 rounded-xl shadow-2xl flex items-center space-x-4">
             <div className="relative h-10 w-10">
                <svg className="h-full w-full" viewBox="0 0 36 36">
                    <circle className="stroke-current text-gray-700" strokeWidth="3" fill="transparent" r="16" cx="18" cy="18" />
                    <circle className="stroke-current text-cyan-500" strokeWidth="3" strokeDasharray={`${(progress.current / (progress.total || 1)) * 100}, 100`} strokeLinecap="round" fill="transparent" r="16" cx="18" cy="18" />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                    {isPaused ? <PauseIcon /> : <Spinner />}
                </div>
             </div>
             <div>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                  {isPaused ? '一時停止中' : (isBulkGeneratingScripts ? 'スクリプト生成中' : isBulkGeneratingAudio ? '音声生成中' : '画像生成中')}
                </p>
                <p className="text-lg font-mono text-white">{progress.current} / {progress.total}</p>
             </div>
             <button
               onClick={togglePause}
               className={`ml-2 p-2 rounded-lg transition-all ${isPaused ? 'bg-green-600 hover:bg-green-700' : 'bg-yellow-600 hover:bg-yellow-700'} text-white`}
               title={isPaused ? '再開' : '一時停止'}
             >
               {isPaused ? <PlayIcon /> : <PauseIcon />}
             </button>
          </div>
        </div>
      )}

      <div className="space-y-8">
        {course_structure.map((module) => (
          <ModuleCard
            key={module.module_key}
            moduleData={module}
            courseMetadata={course_metadata}
          />
        ))}
      </div>

      {/* Finalization Section at the End */}
      <div className="mt-16 pt-12 border-t border-gray-700">
        <div className="bg-gray-800/40 rounded-2xl p-8 border border-dashed border-gray-600 flex flex-col items-center text-center">
          <div className="bg-indigo-600/20 p-4 rounded-full mb-4">
            <GenerateIcon />
          </div>
          <h3 className="text-2xl font-bold text-white mb-2">コースコンテンツを完成させる</h3>
          <p className="text-gray-400 mb-8 max-w-md">
            構成に満足したら、すべてのレッスンのスクリプトと音声を一気に生成できます。生成後は右上のボタンからZIPとしてダウンロード可能です。
          </p>

          <div className="flex flex-col sm:flex-row gap-4 w-full max-w-lg">
            <button
              onClick={handleBulkGenerateScripts}
              disabled={isAnyLoading}
              className="flex-1 flex items-center justify-center space-x-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-700 text-white px-6 py-4 rounded-xl font-extrabold transition-all shadow-xl shadow-indigo-500/20 active:scale-95 disabled:shadow-none"
            >
              {isBulkGeneratingScripts ? <Spinner /> : <GenerateIcon />}
              <span>すべてのスクリプトを生成</span>
            </button>
            <button
              onClick={handleBulkGenerateAudio}
              disabled={isAnyLoading}
              className="flex-1 flex items-center justify-center space-x-3 bg-cyan-600 hover:bg-cyan-700 disabled:bg-gray-700 text-white px-6 py-4 rounded-xl font-extrabold transition-all shadow-xl shadow-cyan-500/20 active:scale-95 disabled:shadow-none"
            >
              {isBulkGeneratingAudio ? <Spinner /> : <PlayIcon />}
              <span>すべての音声を生成</span>
            </button>
            <button
              onClick={handleBulkGenerateImages}
              disabled={isAnyLoading}
              className="flex-1 flex items-center justify-center space-x-3 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-700 text-white px-6 py-4 rounded-xl font-extrabold transition-all shadow-xl shadow-purple-500/20 active:scale-95 disabled:shadow-none"
            >
              {isBulkGeneratingImages ? <Spinner /> : <ImageIcon />}
              <span>すべての解説画像を生成</span>
            </button>
          </div>

          <p className="mt-6 text-[10px] text-gray-500 uppercase tracking-widest font-medium italic">
            ※ 大量の生成には数分かかる場合があります。進捗バーから一時停止・再開が可能です。
          </p>
        </div>
      </div>
    </div>
  );
};

export default CourseOutline;
