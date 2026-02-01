
import React, { useState, useCallback } from 'react';
import { CourseMetadata, Section } from '../types';
import LessonCard from './LessonCard';
import { useAudio } from '../contexts/AudioContext';
import JSZip from 'jszip';
import { pcmToMp3, triggerDownload, sanitizeFilename, base64ToPngBlob } from '../utils/audioUtils';
import { DownloadIcon } from './icons/Icons';
import Spinner from './Spinner';

interface SectionCardProps {
  sectionData: Section;
  moduleContext: { name: string; description: string };
  courseMetadata: CourseMetadata;
}

const SectionCard: React.FC<SectionCardProps> = ({ sectionData, moduleContext, courseMetadata }) => {
  const sectionName = sectionData.section_key.split('_').slice(1).join(' ');
  const { audioCollection } = useAudio();
  const [isZipping, setIsZipping] = useState(false);

  const sectionHasContent = sectionData.lessons.some(lesson => {
    const lessonId = `${moduleContext.name}-${sectionName}-${lesson.lesson_number}`;
    return audioCollection.has(lessonId);
  });

  const handleDownloadSection = useCallback(async () => {
    setIsZipping(true);
    try {
      const zip = new JSZip();

      sectionData.lessons.forEach(lesson => {
        const lessonId = `${moduleContext.name}-${sectionName}-${lesson.lesson_number}`;
        const info = audioCollection.get(lessonId);
        if (!info) return;

        const voiceTag = info.voice ? `_${info.voice}` : '';
        const baseFilename = `${sanitizeFilename(info.lessonNumber + '_' + info.lessonTitle)}${voiceTag}`;

        zip.file(`${baseFilename}.txt`, info.script);

        if (info.audioData) {
          const mp3Blob = pcmToMp3(info.audioData);
          zip.file(`${baseFilename}.mp3`, mp3Blob);
        }

        if (info.imageData) {
          const imgBlob = base64ToPngBlob(info.imageData);
          zip.file(`${baseFilename}_解説.png`, imgBlob);
        }
      });

      const zipBlob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
      const zipFilename = `${sanitizeFilename(sectionName)}.zip`;
      triggerDownload(zipBlob, zipFilename);
    } catch (err) {
      console.error('Section ZIP error:', err);
    } finally {
      setIsZipping(false);
    }
  }, [sectionData, moduleContext, sectionName, audioCollection]);

  return (
    <div className="bg-gray-900/50 rounded-lg p-4">
      <div className="flex items-center justify-between mb-3">
        <h4 className="font-semibold text-gray-200">{sectionName.replace(/([A-Z])/g, ' $1').trim()}</h4>
        {sectionHasContent && (
          <button
            onClick={handleDownloadSection}
            disabled={isZipping}
            className="p-1.5 bg-gray-700 rounded-full text-gray-400 hover:bg-gray-600 hover:text-white transition-colors disabled:opacity-50"
            title="このセクションをZIPでダウンロード"
            aria-label="このセクションをZIPでダウンロード"
          >
            {isZipping ? <Spinner /> : <DownloadIcon />}
          </button>
        )}
      </div>
      <div className="space-y-3">
        {sectionData.lessons.map((lesson, index) => (
          <LessonCard
            key={`${sectionData.section_key}-lesson-${index}`}
            lesson={lesson}
            moduleContext={moduleContext}
            sectionName={sectionName}
            courseMetadata={courseMetadata}
          />
        ))}
      </div>
    </div>
  );
};

export default SectionCard;
