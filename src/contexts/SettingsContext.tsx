import React, { createContext, useState, useMemo, useContext, useCallback } from 'react';
import { AVAILABLE_VOICES, DEFAULT_PROMPT_TEMPLATE } from '../constants';

interface SettingsContextType {
  globalVoice: string;
  setGlobalVoice: (voice: string) => void;
  promptTemplate: string;
  setPromptTemplate: (template: string) => void;
  instructorName: string;
  setInstructorName: (name: string) => void;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [globalVoice, setGlobalVoice] = useState<string>(AVAILABLE_VOICES[0].name);
  const [promptTemplate, setPromptTemplateState] = useState<string>(DEFAULT_PROMPT_TEMPLATE);
  const [instructorName, setInstructorName] = useState<string>('');

  const setPromptTemplate = useCallback((template: string) => {
    setPromptTemplateState(template);
  }, []);

  const value = useMemo(() => ({
    globalVoice,
    setGlobalVoice,
    promptTemplate,
    setPromptTemplate,
    instructorName,
    setInstructorName,
  }), [globalVoice, promptTemplate, setPromptTemplate, instructorName]);

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
};
