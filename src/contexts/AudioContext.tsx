
import React, { createContext, useState, useCallback, useContext } from 'react';

export interface AudioInfo {
  audioData?: string; // base64 pcm
  imageData?: string; // base64 PNG
  script: string;
  lessonTitle: string;
  lessonNumber: string;
  sectionName: string;
  moduleName: string;
  voice?: string; // Voice name used for generation
}

interface AudioContextType {
  audioCollection: Map<string, AudioInfo>;
  addAudio: (lessonId: string, info: Partial<AudioInfo>) => void;
  clearAudio: () => void;
}

const AudioContext = createContext<AudioContextType | undefined>(undefined);

export const AudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [audioCollection, setAudioCollection] = useState<Map<string, AudioInfo>>(new Map());

  const addAudio = useCallback((lessonId: string, info: Partial<AudioInfo>) => {
    setAudioCollection(prev => {
      const newMap = new Map(prev);
      const existingInfo: Partial<AudioInfo> = newMap.get(lessonId) || {};
      const finalInfo = { ...existingInfo, ...info };

      // An entry must have a script to be valid.
      if (finalInfo.script) {
        newMap.set(lessonId, finalInfo as AudioInfo);
      }
      return newMap;
    });
  }, []);

  const clearAudio = useCallback(() => {
    setAudioCollection(new Map());
  }, []);

  return (
    <AudioContext.Provider value={{ audioCollection, addAudio, clearAudio }}>
      {children}
    </AudioContext.Provider>
  );
};

export const useAudio = () => {
  const context = useContext(AudioContext);
  if (context === undefined) {
    throw new Error('useAudio must be used within an AudioProvider');
  }
  return context;
};
