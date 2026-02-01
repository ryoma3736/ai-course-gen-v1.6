
import React, { useState, useCallback } from 'react';
import { CourseStructure } from './types';
import Header from './components/Header';
import CourseStructureInput from './components/CourseStructureInput';
import CourseOutline from './components/CourseOutline';
import { useAudio } from './contexts/AudioContext';
import CharacterSettings from './components/CharacterSettings';

const App: React.FC = () => {
  const [jsonInput, setJsonInput] = useState<string>('');
  const [courseData, setCourseData] = useState<CourseStructure | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const { clearAudio } = useAudio();
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const handleLoadCourse = useCallback(() => {
    clearAudio(); // Clear old audio data when a new course is loaded
    try {
      const parsedData = JSON.parse(jsonInput);
      // A simple validation to check for the top-level keys
      if (parsedData.course_metadata && parsedData.course_structure) {
        setCourseData(parsedData);
        setParseError(null);
      } else {
        throw new Error("必須キーがありません: 'course_metadata' または 'course_structure'");
      }
    } catch (error) {
      setCourseData(null);
      if (error instanceof Error) {
        setParseError(`無効なJSON形式です: ${error.message}`);
      } else {
        setParseError("解析中に不明なエラーが発生しました。");
      }
    }
  }, [jsonInput, clearAudio]);

  return (
    <div className="min-h-screen bg-gray-900">
      <Header onSettingsClick={() => setIsSettingsOpen(true)} courseData={courseData} />
      <CharacterSettings isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />

      <main className="p-4 sm:p-6 lg:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 max-w-7xl mx-auto">
          <div className="lg:col-span-1">
            <div className="lg:sticky lg:top-24">
              <CourseStructureInput
                value={jsonInput}
                onChange={setJsonInput}
                onLoad={handleLoadCourse}
                error={parseError}
              />
            </div>
          </div>
          <div className="lg:col-span-2 lg:h-[calc(100vh-8rem)] lg:overflow-y-auto scrollbar-custom">
            <CourseOutline courseData={courseData} />
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
