
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Lesson, CourseMetadata } from '../types';
import { generateScriptForLesson, generateAudioFromText, generateImageForLesson } from '../services/geminiService';
import Spinner from './Spinner';
import { GenerateIcon, PlayIcon, StopIcon, DownloadIcon, ImageIcon } from './icons/Icons';
import { useAudio } from '../contexts/AudioContext';
import { pcmToMp3, triggerDownload, sanitizeFilename, base64ToPngBlob } from '../utils/audioUtils';
import { useSettings } from '../contexts/SettingsContext';
import { AVAILABLE_VOICES } from '../constants';

interface LessonCardProps {
  lesson: Lesson;
  moduleContext: { name: string; description: string };
  sectionName: string;
  courseMetadata: CourseMetadata;
}

function decodeBase64(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

const LessonCard: React.FC<LessonCardProps> = ({ lesson, moduleContext, sectionName, courseMetadata }) => {
  const lessonId = `${moduleContext.name}-${sectionName}-${lesson.lesson_number}`;
  const { audioCollection, addAudio } = useAudio();
  const contextData = audioCollection.get(lessonId);

  // States synchronized with context or user interactions
  const [script, setScript] = useState<string>(contextData?.script || '');
  const [audioData, setAudioData] = useState<string | null>(contextData?.audioData || null);
  const [imageData, setImageData] = useState<string | null>(contextData?.imageData || null);

  const [isGeneratingScript, setIsGeneratingScript] = useState<boolean>(false);
  const [scriptError, setScriptError] = useState<string | null>(null);
  const [isFetchingAudio, setIsFetchingAudio] = useState<boolean>(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [isGeneratingImage, setIsGeneratingImage] = useState<boolean>(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const audioContextRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const { globalVoice, promptTemplate, instructorName } = useSettings();
  const [lessonVoice, setLessonVoice] = useState<string | null>(null);

  const effectiveVoice = lessonVoice || globalVoice;

  // Sync state when context changes (e.g., from bulk generation)
  useEffect(() => {
    if (contextData) {
      if (contextData.script) setScript(contextData.script);
      if (contextData.audioData) setAudioData(contextData.audioData);
      if (contextData.imageData) setImageData(contextData.imageData);
    } else {
      setScript('');
      setAudioData(null);
      setImageData(null);
    }
  }, [contextData]);

  const handleGenerateScript = useCallback(async () => {
    setIsGeneratingScript(true);
    setScriptError(null);
    try {
      const generatedScript = await generateScriptForLesson(promptTemplate, courseMetadata, moduleContext, sectionName, lesson, instructorName);
      setScript(generatedScript);
      addAudio(lessonId, {
        script: generatedScript,
        lessonTitle: lesson.lesson_title,
        lessonNumber: lesson.lesson_number,
        sectionName: sectionName,
        moduleName: moduleContext.name,
      });
    } catch (err) {
      setScriptError(err instanceof Error ? err.message : '不明なエラーが発生しました。');
    } finally {
      setIsGeneratingScript(false);
    }
  }, [courseMetadata, moduleContext, sectionName, lesson, promptTemplate, addAudio, lessonId, instructorName]);

  const stopAudio = useCallback(() => {
    if (audioSourceRef.current) {
      audioSourceRef.current.stop();
      audioSourceRef.current.disconnect();
      audioSourceRef.current = null;
    }
    setIsPlaying(false);
  }, []);

  const handleVoiceChange = (newVoice: string) => {
    setLessonVoice(newVoice);
    if (audioData) {
      setAudioData(null);
      stopAudio();
    }
  };

  const playAudio = useCallback(async (base64Audio: string) => {
    try {
      if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      }
      const audioContext = audioContextRef.current;
      await audioContext.resume();

      const decodedBytes = decodeBase64(base64Audio);
      const audioBuffer = await decodeAudioData(decodedBytes, audioContext, 24000, 1);

      stopAudio();

      const source = audioContext.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(audioContext.destination);
      source.onended = () => {
        setIsPlaying(false);
        audioSourceRef.current = null;
      };
      source.start(0);

      audioSourceRef.current = source;
      setIsPlaying(true);
      setAudioError(null);
    } catch (err) {
      setAudioError(err instanceof Error ? `音声再生エラー: ${err.message}` : '音声の再生に失敗しました。');
      setIsPlaying(false);
    }
  }, [stopAudio]);

  const handleToggleAudio = useCallback(async () => {
    if (isPlaying) {
      stopAudio();
      return;
    }

    if (audioData) {
      await playAudio(audioData);
    } else if (script) {
      setIsFetchingAudio(true);
      setAudioError(null);
      try {
        const newAudioData = await generateAudioFromText(script, effectiveVoice);
        setAudioData(newAudioData);
        // Save to context with the voice used
        addAudio(lessonId, {
          audioData: newAudioData,
          voice: effectiveVoice
        });
        await playAudio(newAudioData);
      } catch (err) {
        setAudioError(err instanceof Error ? err.message : '音声の取得中に不明なエラーが発生しました。');
      } finally {
        setIsFetchingAudio(false);
      }
    }
  }, [isPlaying, stopAudio, audioData, script, playAudio, addAudio, lessonId, effectiveVoice]);

  const handleDownload = useCallback(async () => {
    if (!audioData) return;

    setIsDownloading(true);
    setAudioError(null);
    try {
        const mp3Blob = pcmToMp3(audioData);
        // Descriptive individual filename
        const voiceSuffix = effectiveVoice ? `_${effectiveVoice}` : '';
        const filename = `${sanitizeFilename(lesson.lesson_number + '_' + lesson.lesson_title)}${voiceSuffix}.mp3`;
        triggerDownload(mp3Blob, filename);
    } catch (err) {
        setAudioError(err instanceof Error ? `ダウンロード失敗: ${err.message}` : 'ダウンロード用の音声処理に失敗しました。');
    } finally {
        setIsDownloading(false);
    }
  }, [audioData, lesson.lesson_title, lesson.lesson_number, effectiveVoice]);

  const handleGenerateImage = useCallback(async () => {
    if (!script) return;
    setIsGeneratingImage(true);
    setImageError(null);
    try {
      const newImageData = await generateImageForLesson(script, lesson.lesson_title, lesson.lesson_number);
      setImageData(newImageData);
      addAudio(lessonId, { imageData: newImageData });
    } catch (err) {
      setImageError(err instanceof Error ? err.message : '画像の生成に失敗しました。');
    } finally {
      setIsGeneratingImage(false);
    }
  }, [script, lesson.lesson_title, lesson.lesson_number, addAudio, lessonId]);

  const handleDownloadImage = useCallback(() => {
    if (!imageData) return;
    const blob = base64ToPngBlob(imageData);
    const filename = `${sanitizeFilename(lesson.lesson_number + '_' + lesson.lesson_title)}_解説.png`;
    triggerDownload(blob, filename);
  }, [imageData, lesson.lesson_number, lesson.lesson_title]);

  useEffect(() => {
    return () => {
      stopAudio();
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close();
      }
    };
  }, [stopAudio]);

  return (
    <div className={`bg-gray-800 p-4 rounded-lg border transition-all duration-300 ${script ? 'border-gray-600' : 'border-gray-700'} hover:shadow-cyan-500/10`}>
      <div className="flex justify-between items-start">
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-100 flex items-center gap-2">
            <span className="bg-gray-700 px-2 py-0.5 rounded text-xs font-bold text-cyan-400">{lesson.lesson_number}</span>
            {lesson.lesson_title}
          </p>
          <div className="flex items-center gap-2 mt-1">
            <p className="text-[10px] text-gray-500 uppercase tracking-tighter">{lesson.script_length_minutes} 分想定</p>
            {script && <span className="h-1 w-1 bg-green-500 rounded-full"></span>}
            {audioData && <span className="h-1 w-1 bg-cyan-500 rounded-full"></span>}
            {imageData && <span className="h-1 w-1 bg-pink-500 rounded-full"></span>}
          </div>
        </div>
        <div className="flex space-x-2 flex-shrink-0">
          <button
            onClick={handleGenerateScript}
            disabled={isGeneratingScript}
            className={`p-2 rounded-full transition-all ${script ? 'bg-indigo-900/40 text-indigo-400' : 'bg-gray-700 text-gray-300'} hover:bg-indigo-600 hover:text-white disabled:opacity-50`}
            aria-label="スクリプトを生成"
            title="スクリプトを生成"
          >
            {isGeneratingScript ? <Spinner /> : <GenerateIcon />}
          </button>
          {script && (
            <button
              onClick={handleGenerateImage}
              disabled={isGeneratingImage}
              className={`p-2 rounded-full transition-all ${imageData ? 'bg-pink-900/40 text-pink-400' : 'bg-gray-700 text-gray-300'} hover:bg-pink-600 hover:text-white disabled:opacity-50`}
              aria-label="解説画像を生成"
              title="解説画像を生成"
            >
              {isGeneratingImage ? <Spinner /> : <ImageIcon />}
            </button>
          )}
          {script && (
            <button
              onClick={handleToggleAudio}
              disabled={isFetchingAudio}
              className={`p-2 rounded-full transition-all ${audioData ? 'bg-cyan-900/40 text-cyan-400' : 'bg-gray-700 text-gray-300'} hover:bg-cyan-600 hover:text-white disabled:opacity-50`}
              aria-label={isPlaying ? '音声を停止' : '音声を再生'}
              title={isPlaying ? '音声を停止' : '音声を再生'}
            >
              {isFetchingAudio ? <Spinner /> : (isPlaying ? <StopIcon /> : <PlayIcon />)}
            </button>
          )}
           {audioData && (
            <button
              onClick={handleDownload}
              disabled={isDownloading || isFetchingAudio}
              className="p-2 bg-gray-700 rounded-full text-gray-300 hover:bg-gray-600 hover:text-white transition-colors disabled:opacity-50"
              aria-label="音声をMP3でダウンロード"
              title="音声をMP3でダウンロード"
            >
              {isDownloading ? <Spinner /> : <DownloadIcon />}
            </button>
          )}
        </div>
      </div>
      {(scriptError || audioError || imageError) && (
        <div className="mt-3 text-[11px] text-red-400 bg-red-900/10 p-2 rounded border border-red-500/20">
          {scriptError && <p>{scriptError}</p>}
          {audioError && <p>{audioError}</p>}
          {imageError && <p>{imageError}</p>}
        </div>
      )}
       {script && (
         <div className="mt-4 space-y-3 animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="flex items-center gap-2">
            <label htmlFor={`voice-${lessonId}`} className="text-[10px] font-bold text-gray-500 uppercase">ボイス選択:</label>
            <select
              id={`voice-${lessonId}`}
              value={effectiveVoice}
              onChange={(e) => handleVoiceChange(e.target.value)}
              className="bg-gray-900/50 border border-gray-700 text-gray-300 text-[10px] rounded px-1.5 py-0.5 focus:ring-1 focus:ring-cyan-500 outline-none"
            >
              {AVAILABLE_VOICES.map(voice => (
                <option key={voice.name} value={voice.name}>
                  {voice.name}
                </option>
              ))}
            </select>
          </div>
          <div className="p-3 bg-gray-900/30 rounded border border-gray-700/50">
            <p className="text-xs text-gray-300 whitespace-pre-wrap font-sans leading-relaxed tracking-wide italic">
              {script}
            </p>
          </div>
          {imageData && (
            <div className="p-3 bg-gray-900/30 rounded border border-pink-700/30">
              <div className="flex items-center justify-between mb-2">
                <p className="text-[10px] font-bold text-pink-400 uppercase tracking-widest">解説画像</p>
                <button
                  onClick={handleDownloadImage}
                  className="p-1.5 bg-gray-700 rounded-full text-gray-300 hover:bg-gray-600 hover:text-white transition-colors"
                  aria-label="画像をダウンロード"
                  title="画像をダウンロード"
                >
                  <DownloadIcon />
                </button>
              </div>
              <img
                src={`data:image/png;base64,${imageData}`}
                alt={`${lesson.lesson_number} ${lesson.lesson_title} 解説画像`}
                className="w-full rounded border border-gray-700/50"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default LessonCard;
