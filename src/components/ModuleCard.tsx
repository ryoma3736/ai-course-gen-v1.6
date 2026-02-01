
import React from 'react';
import { CourseMetadata, Module } from '../types';
import SectionCard from './SectionCard';

interface ModuleCardProps {
  moduleData: Module;
  courseMetadata: CourseMetadata;
}

const ModuleCard: React.FC<ModuleCardProps> = ({ moduleData, courseMetadata }) => {
  const moduleName = moduleData.module_key.split('_').slice(1).join(' ');

  return (
    <div className="bg-gray-800 rounded-xl shadow-md overflow-hidden">
      <div className="p-6 bg-gray-800/50">
        <div className="tracking-wide text-sm text-cyan-400 font-semibold">{moduleName.replace(/([A-Z])/g, ' $1').trim()}</div>
        <p className="mt-2 text-gray-300">{moduleData.description}</p>
      </div>
      <div className="px-6 py-4 space-y-4">
        {moduleData.sections.map((section) => (
          <SectionCard
            key={section.section_key}
            sectionData={section}
            moduleContext={{ name: moduleName, description: moduleData.description }}
            courseMetadata={courseMetadata}
          />
        ))}
      </div>
    </div>
  );
};

export default ModuleCard;
